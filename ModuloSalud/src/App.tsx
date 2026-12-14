import React, { useState, useMemo } from 'react';
import {
  DayOfWeekKey,
  HealthState,
  HealthTab,
  MealSlot,
  ShoppingCategory
} from './types';
import {
  createInitialHealthState,
  DAYS_OF_WEEK,
  loadHealthState,
  MEAL_SLOTS,
  saveHealthState,
  SHOPPING_CATEGORIES
} from './storage';
import { loadFinanceState, saveFinanceState } from '../../ModuloFinanzas/src/utils/storage';
import {
  Utensils,
  ShoppingCart,
  Stethoscope,
  Plus,
  Check,
  Trash2,
  Syringe,
  AlertTriangle,
  Calendar,
  Wallet,
  RotateCcw,
  Sparkles,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { format } from 'date-fns';
import confetti from 'canvas-confetti';

const getTodayDayKey = (): DayOfWeekKey => {
  const map: Record<number, DayOfWeekKey> = {
    0: 'dom',
    1: 'lun',
    2: 'mar',
    3: 'mie',
    4: 'jue',
    5: 'vie',
    6: 'sab'
  };
  return map[new Date().getDay()] || 'lun';
};

export function App() {
  const [state, setState] = useState<HealthState>(() => loadHealthState());
  const [activeTab, setActiveTab] = useState<HealthTab>('meals');
  const [selectedDay, setSelectedDay] = useState<DayOfWeekKey>(() => getTodayDayKey());
  const [toast, setToast] = useState<string | null>(null);

  // Shopping form
  const [newShopName, setNewShopName] = useState('');
  const [newShopQty, setNewShopQty] = useState('');
  const [newShopEst, setNewShopEst] = useState('');
  const [newShopCat, setNewShopCat] = useState<ShoppingCategory>('verdu_carne');

  // New Appointment form
  const [showAptForm, setShowAptForm] = useState(false);
  const [aptTitle, setAptTitle] = useState('');
  const [aptPlace, setAptPlace] = useState('Sanatorio Allende');
  const [aptDate, setAptDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [aptTime, setAptTime] = useState('10:00');
  const [aptNotes, setAptNotes] = useState('');

  // New Medication form
  const [showMedForm, setShowMedForm] = useState(false);
  const [medName, setMedName] = useState('');
  const [medSchedule, setMedSchedule] = useState('');
  const [medDoses, setMedDoses] = useState('4');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const updateState = (updater: (prev: HealthState) => HealthState) => {
    setState((prev) => {
      const next = updater(prev);
      saveHealthState(next);
      return next;
    });
  };

  const handleMealChange = (day: DayOfWeekKey, slot: MealSlot, value: string) => {
    updateState((prev) => ({
      ...prev,
      meals: {
        ...prev.meals,
        [day]: {
          ...prev.meals[day],
          [slot]: value
        }
      }
    }));
  };

  const handleAddShoppingItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShopName.trim()) return;
    const est = parseFloat(newShopEst);
    updateState((prev) => ({
      ...prev,
      shoppingList: [
        {
          id: `sh-${Date.now()}`,
          name: newShopName.trim(),
          quantity: newShopQty.trim() || undefined,
          category: newShopCat,
          checked: false,
          estimatedArs: !isNaN(est) && est > 0 ? est : undefined
        },
        ...prev.shoppingList
      ]
    }));
    setNewShopName('');
    setNewShopQty('');
    setNewShopEst('');
  };

  const handleToggleShopping = (id: string) => {
    updateState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.map((i) =>
        i.id === id ? { ...i, checked: !i.checked } : i
      )
    }));
  };

  const handleSendCheckedToFinance = () => {
    const checkedItems = state.shoppingList.filter((i) => i.checked);
    if (checkedItems.length === 0) return;

    const estimatedSum = checkedItems.reduce((s, i) => s + (i.estimatedArs || 0), 0);
    const input = prompt(
      `Vas a registrar en Finanzas ${checkedItems.length} ítem(s) tildados.\n¿Cuánto gastaste en total (en ARS)?`,
      estimatedSum > 0 ? String(estimatedSum) : ''
    );
    if (!input) return;
    const total = parseFloat(input);
    if (isNaN(total) || total <= 0) return;

    const fin = loadFinanceState();
    saveFinanceState({
      ...fin,
      transactions: [
        {
          id: `tx-shop-${Date.now()}`,
          title: `Compra Súper (${checkedItems.length} ítems)`,
          amount: total,
          currency: 'ARS',
          type: 'expense',
          category: 'comida',
          date: format(new Date(), 'yyyy-MM-dd'),
          note: checkedItems.map((i) => i.name).join(', ').slice(0, 120),
          sourceType: 'manual'
        },
        ...fin.transactions
      ]
    });

    // Clear checked items from shopping list
    updateState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((i) => !i.checked)
    }));

    confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
    notify(`✓ Gasto de $${total.toLocaleString('es-AR')} enviado a Finanzas y lista limpiada`);
  };

  const handleApplyDose = (medId: string) => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    updateState((prev) => ({
      ...prev,
      medications: prev.medications.map((m) =>
        m.id === medId
          ? {
              ...m,
              dosesRemaining: Math.max(0, m.dosesRemaining - 1),
              historyDates: [todayStr, ...m.historyDates]
            }
          : m
      )
    }));
    confetti({ particleCount: 25, spread: 45, origin: { y: 0.65 } });
    notify('✓ Aplicación registrada hoy');
  };

  const handleRefillDose = (medId: string, add: number) => {
    updateState((prev) => ({
      ...prev,
      medications: prev.medications.map((m) =>
        m.id === medId ? { ...m, dosesRemaining: Math.max(0, m.dosesRemaining + add) } : m
      )
    }));
  };

  const handleAddAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aptTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      appointments: [
        {
          id: `apt-${Date.now()}`,
          title: aptTitle.trim(),
          place: aptPlace.trim() || 'Consultorio',
          date: aptDate,
          time: aptTime || undefined,
          notes: aptNotes.trim() || undefined,
          completed: false
        },
        ...prev.appointments
      ]
    }));
    setAptTitle('');
    setAptNotes('');
    setShowAptForm(false);
    notify('✓ Turno médico agendado');
  };

  const handleAddMedication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    updateState((prev) => ({
      ...prev,
      medications: [
        ...prev.medications,
        {
          id: `med-${Date.now()}`,
          name: medName.trim(),
          scheduleNote: medSchedule.trim() || 'Según indicación médica',
          dosesRemaining: Math.max(0, parseInt(medDoses) || 1),
          alertThreshold: 1,
          historyDates: []
        }
      ]
    }));
    setMedName('');
    setMedSchedule('');
    setShowMedForm(false);
  };

  const pendingShoppingCount = state.shoppingList.filter((i) => !i.checked).length;
  const checkedShoppingCount = state.shoppingList.filter((i) => i.checked).length;
  const lowDoseAlerts = state.medications.filter((m) => m.dosesRemaining <= m.alertThreshold).length;
  const pendingAptsCount = state.appointments.filter((a) => !a.completed).length;

  const estimatedPendingArs = useMemo(
    () =>
      state.shoppingList
        .filter((i) => !i.checked)
        .reduce((sum, i) => sum + (i.estimatedArs || 0), 0),
    [state.shoppingList]
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-2 sm:p-4 md:p-6">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-emerald-950/95 border-2 border-emerald-400 text-emerald-200 px-4 py-2 rounded-2xl text-xs font-black shadow-2xl animate-fadeIn">
          {toast}
        </div>
      )}

      <div className="w-full max-w-6xl mx-auto flex flex-col gap-5 animate-fadeIn">
        {/* Header */}
        <header className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-lime-500 to-emerald-400 flex items-center justify-center text-slate-950 shadow-duo-green">
              <Utensils className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-base sm:text-lg text-white leading-none">
                  JARVIS SALUD & COMIDAS
                </h1>
                <span className="text-[10px] font-extrabold text-lime-300 bg-lime-950/80 px-2 py-0.5 rounded-full border border-lime-700/60">
                  ALMANAQUE + SÚPER
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Menú semanal de heladera, lista de compras y control médico/vacuna
              </p>
            </div>
          </div>

          {/* Section Switcher */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-2xl border-2 border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('meals')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'meals'
                  ? 'bg-emerald-500 text-slate-950 shadow-duo-emerald'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Comidas</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('shopping')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'shopping'
                  ? 'bg-cyan-500 text-slate-950 shadow-duo-cyan'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Compras</span>
              {pendingShoppingCount > 0 && (
                <span
                  className={`text-[10px] font-mono px-1.5 rounded-full ${
                    activeTab === 'shopping' ? 'bg-black/25' : 'bg-slate-800 text-cyan-300'
                  }`}
                >
                  {pendingShoppingCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('medical')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'medical'
                  ? 'bg-rose-500 text-white shadow-duo-rose'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Médico</span>
              {(lowDoseAlerts > 0 || pendingAptsCount > 0) && (
                <span
                  className={`text-[10px] font-mono px-1.5 rounded-full ${
                    activeTab === 'medical' ? 'bg-black/25' : 'bg-rose-950 text-rose-300'
                  }`}
                >
                  {lowDoseAlerts + pendingAptsCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* TAB 1: ALMANAQUE SEMANAL DE COMIDAS */}
        {activeTab === 'meals' && (
          <div className="space-y-4">
            {/* Day Selector Pills */}
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS_OF_WEEK.map((d) => {
                const isSelected = selectedDay === d.key;
                const isToday = getTodayDayKey() === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSelectedDay(d.key)}
                    className={`py-2.5 px-1 rounded-2xl border-2 text-xs font-black transition-all flex flex-col items-center gap-0.5 ${
                      isSelected
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-duo-emerald'
                        : isToday
                        ? 'bg-slate-900 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{d.short}</span>
                    {isToday && (
                      <span
                        className={`text-[9px] uppercase ${
                          isSelected ? 'text-slate-950' : 'text-emerald-400'
                        }`}
                      >
                        HOY
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Day 4 Meal Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {MEAL_SLOTS.map((slot) => (
                <div key={slot.key} className="duo-card p-4 bg-slate-900/90 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <span className="text-base">{slot.emoji}</span>
                      <span>{slot.label}</span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">
                      {DAYS_OF_WEEK.find((d) => d.key === selectedDay)?.label}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={state.meals[selectedDay][slot.key]}
                    onChange={(e) => handleMealChange(selectedDay, slot.key, e.target.value)}
                    placeholder={`¿Qué vas a comer en ${slot.label.toLowerCase()}?`}
                    className="w-full bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-sm font-bold text-white outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Quick Favorite Meals Chips */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-3.5 space-y-2">
              <span className="text-[11px] font-black uppercase text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-lime-400" />
                <span>Platos frecuentes (clic para copiar al Almuerzo o Cena de este día)</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {state.favoriteMeals.map((meal) => (
                  <button
                    key={meal}
                    type="button"
                    onClick={() => {
                      handleMealChange(selectedDay, 'almuerzo', meal);
                      notify(`✓ "${meal}" asignado al almuerzo`);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-emerald-950 border border-slate-700 hover:border-emerald-500/60 text-xs font-bold text-slate-200 transition-colors"
                  >
                    + {meal}
                  </button>
                ))}
              </div>
            </div>

            {/* Full Week Overview Table (PC) */}
            <div className="hidden lg:block bg-slate-900/70 border border-slate-800 rounded-3xl p-4 overflow-x-auto">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 mb-3">
                Vista Almanaque de Heladera (Semana Completa)
              </h3>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-2">Día</th>
                    <th className="py-2 px-2">☕ Desayuno</th>
                    <th className="py-2 px-2">🍽️ Almuerzo</th>
                    <th className="py-2 px-2">🧉 Merienda</th>
                    <th className="py-2 px-2">🌙 Cena</th>
                  </tr>
                </thead>
                <tbody>
                  {DAYS_OF_WEEK.map((d) => (
                    <tr
                      key={d.key}
                      onClick={() => setSelectedDay(d.key)}
                      className={`border-b border-slate-800/60 cursor-pointer transition-colors ${
                        selectedDay === d.key ? 'bg-emerald-950/30 text-white' : 'hover:bg-slate-800/40 text-slate-300'
                      }`}
                    >
                      <td className="py-2.5 px-2 font-black text-emerald-300">{d.label}</td>
                      <td className="py-2.5 px-2 font-medium">{state.meals[d.key].desayuno || '—'}</td>
                      <td className="py-2.5 px-2 font-medium">{state.meals[d.key].almuerzo || '—'}</td>
                      <td className="py-2.5 px-2 font-medium">{state.meals[d.key].merienda || '—'}</td>
                      <td className="py-2.5 px-2 font-medium">{state.meals[d.key].cena || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: LISTA DE COMPRAS INTELIGENTE */}
        {activeTab === 'shopping' && (
          <div className="space-y-4">
            {/* Add Item Form */}
            <form
              onSubmit={handleAddShoppingItem}
              className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-4 flex flex-col gap-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  required
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  placeholder="¿Qué hay que comprar? (ej: Huevos, Pollo, PLA Negro, Vinagre...)"
                  className="sm:col-span-5 bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
                />
                <input
                  type="text"
                  value={newShopQty}
                  onChange={(e) => setNewShopQty(e.target.value)}
                  placeholder="Cant. (ej: 2 kg)"
                  className="sm:col-span-2 bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                />
                <input
                  type="number"
                  value={newShopEst}
                  onChange={(e) => setNewShopEst(e.target.value)}
                  placeholder="$ Estimado"
                  className="sm:col-span-2 bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
                />
                <select
                  value={newShopCat}
                  onChange={(e) => setNewShopCat(e.target.value as ShoppingCategory)}
                  className="sm:col-span-3 bg-slate-950 border-2 border-slate-800 rounded-xl px-2.5 py-2 text-xs font-bold text-white outline-none"
                >
                  {SHOPPING_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-400">
                  Pendiente estimado:{' '}
                  <strong className="text-cyan-300 font-mono">
                    ${estimatedPendingArs.toLocaleString('es-AR')}
                  </strong>
                </span>
                <div className="flex items-center gap-2">
                  {checkedShoppingCount > 0 && (
                    <button
                      type="button"
                      onClick={handleSendCheckedToFinance}
                      className="duo-btn-emerald text-slate-950 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5"
                    >
                      <Wallet className="w-4 h-4" />
                      <span>Mandar {checkedShoppingCount} a Finanzas</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    className="duo-btn-cyan text-slate-950 text-xs font-black px-4 py-2 rounded-xl flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>Agregar</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Items */}
            <div className="space-y-2">
              {state.shoppingList.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-slate-800 rounded-3xl text-xs font-bold text-slate-500">
                  Lista de compras vacía ✨
                </div>
              ) : (
                state.shoppingList.map((item) => {
                  const cat =
                    SHOPPING_CATEGORIES.find((c) => c.id === item.category) || SHOPPING_CATEGORIES[0];
                  return (
                    <div
                      key={item.id}
                      className={`duo-card p-3 flex items-center gap-3 ${
                        item.checked ? 'opacity-60 border-emerald-500/40 bg-slate-900/50' : 'bg-slate-900/90'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleShopping(item.id)}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                          item.checked
                            ? 'bg-emerald-500 text-slate-950 shadow-duo-emerald'
                            : 'bg-slate-800 border-2 border-slate-600 hover:border-cyan-400'
                        }`}
                      >
                        {item.checked && <Check className="w-4 h-4 stroke-[3]" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`font-extrabold text-sm ${
                              item.checked ? 'line-through text-slate-500' : 'text-white'
                            }`}
                          >
                            {item.name}
                          </span>
                          {item.quantity && (
                            <span className="text-[11px] font-bold text-slate-400">
                              ({item.quantity})
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${cat.badgeClass}`}
                          >
                            {cat.label}
                          </span>
                        </div>
                      </div>

                      {item.estimatedArs && (
                        <span className="font-mono text-xs font-black text-slate-300 shrink-0">
                          ~${item.estimatedArs.toLocaleString('es-AR')}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            shoppingList: prev.shoppingList.filter((i) => i.id !== item.id)
                          }))
                        }
                        className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CONTROL MÉDICO, VACUNA Y TURNOS */}
        {activeTab === 'medical' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* MEDICATIONS / VACCINE */}
            <section className="bg-slate-900/75 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                  <Syringe className="w-4 h-4" />
                  <span>Medicación & Vacuna Semanal</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowMedForm((v) => !v)}
                  className="text-[11px] font-black text-rose-300 bg-rose-950/70 border border-rose-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar</span>
                </button>
              </div>

              {showMedForm && (
                <form onSubmit={handleAddMedication} className="bg-slate-950 p-3 rounded-2xl border border-slate-800 space-y-2">
                  <input
                    type="text"
                    required
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    placeholder="Nombre (ej: Ozempic, Vitaminas...)"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={medSchedule}
                      onChange={(e) => setMedSchedule(e.target.value)}
                      placeholder="Frecuencia / horario"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={medDoses}
                      onChange={(e) => setMedDoses(e.target.value)}
                      placeholder="Dosis"
                      className="w-20 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-white outline-none"
                    />
                  </div>
                  <button type="submit" className="duo-btn-rose text-white text-xs font-black px-3 py-1.5 rounded-xl">
                    Guardar
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {state.medications.map((med) => {
                  const isLow = med.dosesRemaining <= med.alertThreshold;
                  return (
                    <div
                      key={med.id}
                      className={`duo-card p-4 space-y-3 ${
                        isLow ? 'border-rose-500/70 bg-rose-950/20' : 'bg-slate-900/90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-extrabold text-sm text-white">{med.name}</h4>
                          <p className="text-xs text-slate-400 font-semibold">{med.scheduleNote}</p>
                        </div>
                        <span
                          className={`font-mono text-xs font-black px-2.5 py-1 rounded-xl border ${
                            isLow
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse'
                              : 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
                          }`}
                        >
                          {med.dosesRemaining} dosis
                        </span>
                      </div>

                      {isLow && (
                        <div className="text-[11px] font-bold text-rose-200 bg-rose-950/60 border border-rose-700/60 rounded-xl p-2 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                          <span>¡Queda poca dosis! Acordate de sacar sobreturno para nueva receta.</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleApplyDose(med.id)}
                          disabled={med.dosesRemaining <= 0}
                          className="duo-btn-emerald disabled:opacity-40 text-slate-950 text-xs font-black px-3 py-1.5 rounded-xl"
                        >
                          ✓ Registrar aplicación hoy
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRefillDose(med.id, 4)}
                            className="text-[11px] font-extrabold px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700"
                          >
                            +4 nueva caja
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateState((prev) => ({
                                ...prev,
                                medications: prev.medications.filter((x) => x.id !== med.id)
                              }))
                            }
                            className="p-1.5 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {med.historyDates.length > 0 && (
                        <p className="text-[10px] font-mono text-slate-400">
                          Últimas aplicaciones: {med.historyDates.slice(0, 4).join(' • ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* MEDICAL APPOINTMENTS */}
            <section className="bg-slate-900/75 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>Turnos & Estudios Médicos</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAptForm((v) => !v)}
                  className="text-[11px] font-black text-cyan-300 bg-cyan-950/70 border border-cyan-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nuevo Turno</span>
                </button>
              </div>

              {showAptForm && (
                <form onSubmit={handleAddAppointment} className="bg-slate-950 p-3 rounded-2xl border border-slate-800 space-y-2">
                  <input
                    type="text"
                    required
                    value={aptTitle}
                    onChange={(e) => setAptTitle(e.target.value)}
                    placeholder="Turno / Estudio (ej: Laboratorio sangre, Nutricionista...)"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={aptPlace}
                      onChange={(e) => setAptPlace(e.target.value)}
                      placeholder="Lugar"
                      className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                    />
                    <input
                      type="date"
                      value={aptDate}
                      onChange={(e) => setAptDate(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-xs font-bold text-white outline-none"
                    />
                    <input
                      type="time"
                      value={aptTime}
                      onChange={(e) => setAptTime(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-xs font-bold text-white outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={aptNotes}
                    onChange={(e) => setAptNotes(e.target.value)}
                    placeholder="Indicaciones (ej: 6 hs ayuno, llevar orden)"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                  />
                  <button type="submit" className="duo-btn-cyan text-slate-950 text-xs font-black px-3 py-1.5 rounded-xl">
                    Agendar
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {state.appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className={`duo-card p-3.5 flex items-start gap-3 ${
                      apt.completed ? 'opacity-60 border-emerald-500/40' : 'bg-slate-900/90'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          appointments: prev.appointments.map((a) =>
                            a.id === apt.id ? { ...a, completed: !a.completed } : a
                          )
                        }))
                      }
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        apt.completed
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 border-2 border-slate-600'
                      }`}
                    >
                      {apt.completed && <Check className="w-4 h-4 stroke-[3]" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <h4
                        className={`font-extrabold text-sm ${
                          apt.completed ? 'line-through text-slate-500' : 'text-white'
                        }`}
                      >
                        {apt.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] font-bold text-cyan-300 mt-0.5 flex-wrap">
                        <span>📍 {apt.place}</span>
                        <span>•</span>
                        <span className="font-mono">📅 {apt.date}</span>
                        {apt.time && (
                          <span className="flex items-center gap-0.5 font-mono">
                            <Clock className="w-3 h-3" /> {apt.time}
                          </span>
                        )}
                      </div>
                      {apt.notes && (
                        <p className="text-[11px] text-amber-300/90 font-semibold mt-1">
                          ⚠️ {apt.notes}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          appointments: prev.appointments.filter((a) => a.id !== apt.id)
                        }))
                      }
                      className="p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        <footer className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-bold">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Jarvis Salud, Comidas & Compras • Conectado a Finanzas</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (confirm('¿Restablecer menú y datos de ejemplo de Salud?')) {
                const seed = createInitialHealthState();
                setState(seed);
                saveHealthState(seed);
              }
            }}
            className="hover:text-rose-400 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset ejemplo</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

export default App;
