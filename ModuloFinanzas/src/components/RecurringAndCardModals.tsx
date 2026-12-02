import React, { useState, useEffect } from 'react';
import { X, CalendarClock, CreditCard, Save } from 'lucide-react';
import { CategoryId, Currency, InstallmentPlan, RecurringExpense } from '../types';
import { EXPENSE_CATEGORIES } from '../utils/categories';
import { sound } from '../utils/sound';
import { formatMoney } from '../utils/currency';
import { getCurrentMonthKey } from '../utils/storage';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (sub: Omit<RecurringExpense, 'id' | 'paidMonths' | 'active'>, existingId?: string) => void;
  initialSub?: RecurringExpense | null;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialSub
}) => {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('ARS');
  const [category, setCategory] = useState<CategoryId>('servicios');
  const [dueDay, setDueDay] = useState('10');

  useEffect(() => {
    if (initialSub) {
      setTitle(initialSub.title);
      setAmount(String(initialSub.amount));
      setCurrency(initialSub.currency);
      setCategory(initialSub.category);
      setDueDay(String(initialSub.dueDay));
    } else {
      setTitle('');
      setAmount('');
      setCurrency('ARS');
      setCategory('servicios');
      setDueDay('10');
    }
  }, [initialSub, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    const day = Math.max(1, Math.min(31, parseInt(dueDay) || 1));
    if (!title.trim() || isNaN(num) || num <= 0) return;

    const matchedCat = EXPENSE_CATEGORIES.find((c) => c.id === category);
    sound.playCoin();
    onSave(
      {
        title: title.trim(),
        amount: num,
        currency,
        category,
        dueDay: day,
        icon: matchedCat?.icon || 'zap'
      },
      initialSub?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-indigo-400" />
            <span>{initialSub ? 'Editar Gasto Fijo' : 'Nuevo Gasto Fijo / Suscripción'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Nombre del Servicio / Gasto Fijo
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Alquiler, Gimnasio, Spotify, Internet"
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-indigo-400 rounded-xl px-3 py-2 text-sm font-bold text-slate-100 outline-none"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Monto Mensual
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="38000"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-indigo-400 rounded-xl px-3 py-2 text-base font-mono font-black text-white outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Moneda
              </label>
              <div className="flex bg-slate-950 p-1 rounded-xl border-2 border-slate-800">
                {(['ARS', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrency(curr);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-black ${
                      currency === curr ? 'bg-indigo-500 text-white' : 'text-slate-400'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-indigo-400 rounded-xl px-3 py-2 text-xs font-bold text-slate-100 outline-none"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Día de Vencimiento (1-31)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                required
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-indigo-400 rounded-xl px-3 py-2 text-xs font-mono font-black text-white outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full duo-btn-purple text-white font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Gasto Fijo</span>
          </button>
        </form>
      </div>
    </div>
  );
};

interface InstallmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (plan: Omit<InstallmentPlan, 'id' | 'paidMonths'>, existingId?: string) => void;
  initialPlan?: InstallmentPlan | null;
}

export const InstallmentModal: React.FC<InstallmentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPlan
}) => {
  const [title, setTitle] = useState('');
  const [cardName, setCardName] = useState('Visa Crédito');
  const [totalAmount, setTotalAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('ARS');
  const [totalInstallments, setTotalInstallments] = useState('6');
  const [paidInstallments, setPaidInstallments] = useState('0');
  const [category, setCategory] = useState<CategoryId>('compras');

  useEffect(() => {
    if (initialPlan) {
      setTitle(initialPlan.title);
      setCardName(initialPlan.cardName);
      setTotalAmount(String(initialPlan.totalAmount));
      setCurrency(initialPlan.currency);
      setTotalInstallments(String(initialPlan.totalInstallments));
      setPaidInstallments(String(initialPlan.paidInstallments));
      setCategory(initialPlan.category);
    } else {
      setTitle('');
      setCardName('Visa Crédito');
      setTotalAmount('');
      setCurrency('ARS');
      setTotalInstallments('6');
      setPaidInstallments('0');
      setCategory('compras');
    }
  }, [initialPlan, isOpen]);

  if (!isOpen) return null;

  const numTotal = parseFloat(totalAmount) || 0;
  const numCount = Math.max(1, parseInt(totalInstallments) || 1);
  const installmentPreview = numTotal > 0 ? numTotal / numCount : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || numTotal <= 0) return;

    const paid = Math.max(0, Math.min(numCount, parseInt(paidInstallments) || 0));
    sound.playCoin();
    onSave(
      {
        title: title.trim(),
        cardName: cardName.trim() || 'Tarjeta',
        totalAmount: numTotal,
        currency,
        totalInstallments: numCount,
        paidInstallments: paid,
        startMonth: initialPlan?.startMonth || getCurrentMonthKey(),
        category
      },
      initialPlan?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-pink-400" />
            <span>{initialPlan ? 'Editar Compra en Cuotas' : 'Nueva Compra en Cuotas'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Producto / Compra
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Zapatillas, Monitor, Pasaje..."
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-pink-400 rounded-xl px-3 py-2 text-sm font-bold text-slate-100 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Tarjeta
              </label>
              <input
                type="text"
                required
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                placeholder="Visa / Master / Naranja"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-pink-400 rounded-xl px-3 py-2 text-xs font-bold text-slate-100 outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-pink-400 rounded-xl px-3 py-2 text-xs font-bold text-slate-100 outline-none"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Precio Total
              </label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="180000"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-pink-400 rounded-xl px-3 py-2 text-base font-mono font-black text-white outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Moneda
              </label>
              <div className="flex bg-slate-950 p-1 rounded-xl border-2 border-slate-800">
                {(['ARS', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrency(curr);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-black ${
                      currency === curr ? 'bg-pink-500 text-white' : 'text-slate-400'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Cantidad de Cuotas
              </label>
              <input
                type="number"
                min="1"
                max="48"
                required
                value={totalInstallments}
                onChange={(e) => setTotalInstallments(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-pink-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Ya Pagadas
              </label>
              <input
                type="number"
                min="0"
                max={numCount}
                value={paidInstallments}
                onChange={(e) => setPaidInstallments(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-pink-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
              />
            </div>
          </div>

          {installmentPreview > 0 && (
            <div className="bg-pink-950/30 border border-pink-700/40 rounded-xl p-2.5 text-xs text-pink-200 font-bold text-center">
              Cuota estimada:{' '}
              <span className="font-mono font-black text-pink-300">
                {formatMoney(installmentPreview, currency)} / mes
              </span>
            </div>
          )}

          <button
            type="submit"
            className="w-full duo-btn-purple text-white font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Plan de Cuotas</span>
          </button>
        </form>
      </div>
    </div>
  );
};
