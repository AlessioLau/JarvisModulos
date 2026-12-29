import React, { useState } from 'react';
import { HubTelemetry } from '../utils/unifiedStorage';
import { DailyMood, MOOD_OPTIONS } from '../utils/hubExtrasStorage';
import { ConfigurableModuleId, MODULE_CATALOG } from '../utils/moduleRegistry';
import {
  CalendarCheck,
  Wallet,
  Brain,
  Flame,
  Lock,
  Unlock,
  ArrowRight,
  Cpu,
  AlertTriangle,
  Download,
  Upload,
  Sparkles,
  CheckCircle2,
  PiggyBank,
  Zap,
  Link2,
  Utensils,
  ShoppingCart,
  Timer,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Pencil,
  Check,
  Trash2,
  BookMarked,
  Blocks,
  Plus,
  Code2
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export type HubModule =
  | 'lobby'
  | 'dump'
  | 'calendario'
  | 'finanzas'
  | 'cerebro'
  | 'farm3d'
  | 'salud'
  | 'facu'
  | 'proyectos';

interface LobbyHomeProps {
  telemetry: HubTelemetry;
  enabledModules: ConfigurableModuleId[];
  manifesto: string;
  todayMood?: DailyMood;
  onUpdateManifesto: (next: string) => void;
  onSelectMood: (mood: DailyMood) => void;
  onSelectModule: (mod: HubModule) => void;
  onQuickDump: (text: string) => void;
  onOpenExplorer: () => void;
  onOpenFocusTimer: () => void;
  onOpenModulesManager: () => void;
  onExportMaster: () => void;
  onImportMaster: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetAllData: () => void;
}

export const LobbyHome: React.FC<LobbyHomeProps> = ({
  telemetry,
  enabledModules,
  manifesto,
  todayMood,
  onUpdateManifesto,
  onSelectMood,
  onSelectModule,
  onQuickDump,
  onOpenExplorer,
  onOpenFocusTimer,
  onOpenModulesManager,
  onExportMaster,
  onImportMaster,
  onResetAllData
}) => {
  const isEnabled = (id: ConfigurableModuleId) => enabledModules.includes(id);
  const availableAddons = MODULE_CATALOG.filter(
    (m) => m.tier === 'addon' && !enabledModules.includes(m.id)
  );
  const [quickText, setQuickText] = useState('');
  const [savedPing, setSavedPing] = useState(false);
  const [manifestoOpen, setManifestoOpen] = useState(true);
  const [editingManifesto, setEditingManifesto] = useState(false);
  const [manifestoDraft, setManifestoDraft] = useState(manifesto);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';

  const todayFormatted = format(new Date(), "EEEE d 'de' MMMM", { locale: es });

  const calPct =
    telemetry.calendar.mandatoryTotal > 0
      ? Math.round((telemetry.calendar.mandatoryDone / telemetry.calendar.mandatoryTotal) * 100)
      : 0;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    onQuickDump(quickText.trim());
    setQuickText('');
    setSavedPing(true);
    setTimeout(() => setSavedPing(false), 2000);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 flex flex-col gap-5 animate-fadeIn">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 border-2 border-slate-800 rounded-[2rem] p-5 sm:p-7 shadow-2xl">
        <div className="absolute -right-12 -top-12 w-56 h-56 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-48 h-48 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-emerald-400 to-purple-500 p-[2px] shadow-lg shrink-0">
              <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center font-black text-2xl text-cyan-300">
                J
              </div>
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>JARVIS OS • CENTRO DE CONTROL</span>
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
                {greeting}, señor.
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 font-bold capitalize mt-0.5">
                {todayFormatted} — Todos los módulos en línea
              </p>
            </div>
          </div>

          {/* Quick Master Backup & Clean Start Bar */}
          <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
            <button
              type="button"
              onClick={onExportMaster}
              className="duo-btn-cyan text-slate-950 text-xs font-black px-3.5 py-2.5 rounded-2xl flex items-center gap-1.5 active:scale-95"
              title="Descarga UN solo JSON con todos los módulos"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Backup Total</span>
            </button>

            <label
              className="px-3.5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-slate-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              title="Restaura todos los módulos desde un Backup Total"
            >
              <Upload className="w-4 h-4 text-indigo-400" />
              <span>Restaurar</span>
              <input type="file" accept=".json" onChange={onImportMaster} className="hidden" />
            </label>

            <button
              type="button"
              onClick={onResetAllData}
              className="px-3 py-2.5 rounded-2xl bg-slate-900 hover:bg-rose-950/70 border-2 border-slate-800 hover:border-rose-500/60 text-slate-400 hover:text-rose-300 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition-all"
              title="Vaciar todos los datos locales y empezar Jarvis desde cero"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Empezar de cero</span>
            </button>
          </div>
        </div>
      </section>

      {/* MANIFIESTO MATUTINO + PULSO DE ÁNIMO + ACCESOS RÁPIDOS (FOCO / FACU) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Manifiesto + Ánimo */}
        <div className="lg:col-span-8 bg-slate-900/85 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setManifestoOpen((v) => !v)}
              className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300"
            >
              <span>🌅 Manifiesto del Día</span>
              {manifestoOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black uppercase text-slate-500 mr-1">
                ¿Cómo arrancás hoy?
              </span>
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMood(m.id)}
                  className={`px-2 py-0.5 rounded-xl text-[11px] font-black border transition-all ${
                    todayMood === m.id
                      ? m.activeClass
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {m.emoji} {m.label}
                </button>
              ))}
            </div>
          </div>

          {manifestoOpen && (
            <div className="relative">
              {editingManifesto ? (
                <div className="flex flex-col gap-2">
                  <textarea
                    value={manifestoDraft}
                    onChange={(e) => setManifestoDraft(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-950 border-2 border-amber-400/60 rounded-2xl p-3 text-xs text-slate-100 font-semibold outline-none leading-relaxed"
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingManifesto(false)}
                      className="px-3 py-1 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateManifesto(manifestoDraft.trim() || manifesto);
                        setEditingManifesto(false);
                      }}
                      className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Guardar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3">
                  <p className="text-xs sm:text-[13px] text-slate-300 font-medium italic leading-relaxed">
                    {manifesto
                      ? `“${manifesto}”`
                      : 'Escribí acá tu manifiesto o recordatorio principal del día (tocá el lápiz para editarlo).'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setManifestoDraft(manifesto);
                      setEditingManifesto(true);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-amber-300 hover:bg-slate-800 shrink-0"
                    title="Editar tu manifiesto"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Tool: Focus Timer + Lavadora */}
        <div className="lg:col-span-4 flex">
          <button
            type="button"
            onClick={onOpenFocusTimer}
            className="w-full duo-card p-4 bg-gradient-to-br from-slate-900 to-indigo-950/50 border-indigo-500/40 hover:border-indigo-400 flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-500/50 text-indigo-300 flex items-center justify-center shrink-0">
                <Timer className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-black text-white block truncate">
                  Timer de Foco + Lavadora 🌀
                </span>
                <span className="text-xs font-bold text-indigo-300 block">
                  Hoy: {(telemetry.extras.focusMinutesToday / 60).toFixed(1)} hs registradas
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  Ruido blanco offline • Acredita Estudio automático
                </span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-indigo-400 shrink-0" />
          </button>
        </div>
      </section>

      {/* QUICK DUMP CAPTURE BAR + KNOWLEDGE GRAPH SUMMARY */}
      <section className="bg-slate-900/90 border-2 border-cyan-500/35 rounded-3xl p-4 shadow-xl flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-black uppercase tracking-wider text-white">
              Captura Rápida al Dump
            </span>
            <span className="text-[11px] font-mono font-bold text-slate-400">
              ({telemetry.knowledge.blocksCount} bloques • {telemetry.knowledge.topicsCount} temas •{' '}
              {telemetry.knowledge.linksCount} vínculos)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenExplorer}
              className="text-[11px] font-black text-indigo-300 bg-indigo-950/70 hover:bg-indigo-900/70 border border-indigo-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Explorar Backlinks</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectModule('dump')}
              className="text-[11px] font-black text-cyan-300 hover:underline flex items-center gap-1"
            >
              <span>Abrir Dump completo →</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleQuickSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Descargá una idea, gasto o pendiente y apretá Enter (usá #tema o @persona para conectar)"
            className="flex-1 bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white placeholder:text-slate-600 outline-none"
          />
          <button
            type="submit"
            disabled={!quickText.trim()}
            className="duo-btn-cyan disabled:opacity-40 text-slate-950 font-black px-4 py-2.5 rounded-2xl text-xs shrink-0 active:scale-95"
          >
            {savedPing ? '✓ Guardado' : 'Guardar'}
          </button>
        </form>
      </section>

      {/* 6 LIVE MODULE CARDS */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* MODULE 1: CALENDARIO / RUTINA */}
        <div
          onClick={() => onSelectModule('calendario')}
          className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-cyan-950/25 border-cyan-500/40 hover:border-cyan-400 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <CalendarCheck className="w-6 h-6" />
              </div>

              <div className="flex items-center gap-1 bg-amber-500/15 border border-amber-500/40 px-2.5 py-1 rounded-xl">
                <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="font-mono font-black text-xs text-amber-300">
                  {telemetry.calendar.streak}d
                </span>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-black text-white">Rutina & Calendario</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Rutinario, obligatorias, pendientes y bóveda de recompensas
              </p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-400">Obligatorias hoy</span>
                <span className="font-mono text-cyan-300">
                  {telemetry.calendar.mandatoryDone}/{telemetry.calendar.mandatoryTotal} ({calPct}%)
                </span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    calPct === 100
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500'
                  }`}
                  style={{ width: `${calPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold pt-1">
                <span className="text-slate-400">
                  Rutinario: {telemetry.calendar.microDone}/{telemetry.calendar.microTotal}
                </span>
                {telemetry.calendar.rewardsUnlocked ? (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <Unlock className="w-3 h-3" /> Recompensas OK
                  </span>
                ) : (
                  <span className="text-amber-400 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Bloqueadas
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="w-full duo-btn-cyan text-slate-950 font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
          >
            <span>Abrir Rutina</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* MODULE 2: FINANZAS (Opcional) */}
        {isEnabled('finanzas') && (
        <div
          onClick={() => onSelectModule('finanzas')}
          className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-emerald-950/25 border-emerald-500/40 hover:border-emerald-400 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Wallet className="w-6 h-6" />
              </div>

              <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-emerald-950/80 text-emerald-300 border border-emerald-700/60">
                1 USD = ${telemetry.finance.exchangeRate}
              </span>
            </div>

            <div>
              <h2 className="text-lg font-black text-white">Finanzas ARS / USD</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Ingresos, gastos, presupuestos, metas, fijos y cuotas
              </p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">
                  Balance del Mes ({telemetry.finance.displayCurrency})
                </span>
                <span
                  className={`text-xl font-black font-mono ${
                    telemetry.finance.balanceNegative ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {telemetry.finance.balanceFormatted}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-800/80">
                <span className="text-cyan-300 flex items-center gap-1">
                  <PiggyBank className="w-3.5 h-3.5" /> Metas: {telemetry.finance.savingsFormatted}
                </span>

                {telemetry.finance.exceededBudgets > 0 ? (
                  <span className="text-rose-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {telemetry.finance.exceededBudgets} tope
                    excedido
                  </span>
                ) : (
                  <span className="text-slate-400">
                    {telemetry.finance.pendingBills} fijos pend.
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="w-full duo-btn-emerald text-slate-950 font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
          >
            <span>Abrir Finanzas</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
        )}

        {/* MODULE 3: CEREBRO (TABLERO & NOTAS) */}
        <div
          onClick={() => onSelectModule('cerebro')}
          className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-purple-950/25 border-purple-500/40 hover:border-purple-400 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/50 text-purple-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Brain className="w-6 h-6" />
              </div>

              {telemetry.brain.urgentCount > 0 && (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-rose-950/80 text-rose-300 border border-rose-700/60">
                  🔥 {telemetry.brain.urgentCount} urgentes
                </span>
              )}
            </div>

            <div>
              <h2 className="text-lg font-black text-white">Cerebro & Notas</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Matriz de Acción (4 columnas) y notas permanentes
              </p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-400">Tarjetas abiertas</span>
                <span className="font-mono text-purple-300">
                  {telemetry.brain.totalOpenCards} pendientes
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-800/80">
                <span className="text-slate-300 flex items-center gap-1">
                  <BookMarked className="w-3.5 h-3.5 text-cyan-400" /> {telemetry.brain.notesCount}{' '}
                  notas guardadas
                </span>
                <span className="text-purple-300">Vinculado a Rutina</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="w-full duo-btn-purple text-white font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
          >
            <span>Abrir Cerebro</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* MODULE 4: GRANJA 3D (Opcional) */}
        {isEnabled('farm3d') && (
        <div
          onClick={() => onSelectModule('farm3d')}
          className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-orange-950/25 border-orange-500/40 hover:border-orange-400 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/50 text-orange-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Cpu className="w-6 h-6" />
              </div>

              {telemetry.farm3d.lowStockCount > 0 && (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-amber-950/80 text-amber-300 border border-amber-700/60">
                  🧵 {telemetry.farm3d.lowStockCount} bajo stock
                </span>
              )}
            </div>

            <div>
              <h2 className="text-lg font-black text-white">Granja 3D</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Impresoras, pedidos, calculadora de costos y stock PLA
              </p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-400">Impresoras activas</span>
                <span className="font-mono text-emerald-300">
                  {telemetry.farm3d.printersPrinting}/{telemetry.farm3d.printersTotal} produciendo
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-800/80">
                <span className="text-slate-300">
                  {telemetry.farm3d.activeOrders3D} pedidos activos
                </span>
                {telemetry.farm3d.printersMaintenance > 0 && (
                  <span className="text-rose-400">
                    🔧 {telemetry.farm3d.printersMaintenance} mant.
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="w-full duo-btn-orange text-white font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
          >
            <span>Abrir Granja 3D</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
        )}

        {/* MODULE 5: SALUD & COMIDAS (Opcional) */}
        {isEnabled('salud') && (
        <div
          onClick={() => onSelectModule('salud')}
          className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-teal-950/25 border-teal-500/40 hover:border-teal-400 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-500/50 text-teal-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Utensils className="w-6 h-6" />
              </div>

              {telemetry.health.lowDoseAlerts > 0 ? (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-rose-950/80 text-rose-300 border border-rose-700/60">
                  💉 Alerta dosis
                </span>
              ) : (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-teal-950/80 text-teal-300 border border-teal-700/60 flex items-center gap-1">
                  <ShoppingCart className="w-3 h-3" /> {telemetry.health.pendingShopping}
                </span>
              )}
            </div>

            <div>
              <h2 className="text-lg font-black text-white">Salud & Comidas</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Almanaque de comidas, compras, vacuna y turnos médicos
              </p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-300 truncate">
                <span className="text-teal-400 font-black">🍽️ Alm:</span>{' '}
                {telemetry.health.todayLunch}
              </div>
              <div className="text-[11px] font-bold text-slate-300 truncate">
                <span className="text-indigo-400 font-black">🌙 Cena:</span>{' '}
                {telemetry.health.todayDinner}
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-800/80">
                <span className="text-slate-400">
                  {telemetry.health.pendingShopping} en compras
                </span>
                <span className="text-teal-300">
                  {telemetry.health.pendingAppointments} turnos
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-[0_4px_0_0_#0f766e] active:translate-y-0.5 transition-all"
          >
            <span>Abrir Salud & Comidas</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
        )}

        {/* MODULE 6: FACULTAD (Opcional) */}
        {isEnabled('facu') && (
        <div
          onClick={() => onSelectModule('facu')}
          className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-violet-950/25 border-violet-500/40 hover:border-violet-400 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-500/50 text-violet-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>

              {telemetry.facu.nextExamText ? (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-amber-950/80 text-amber-300 border border-amber-700/60">
                  📅 {telemetry.facu.nextExamText}
                </span>
              ) : (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-violet-950/80 text-violet-300 border border-violet-700/60">
                  {telemetry.facu.subjectsCount} mat.
                </span>
              )}
            </div>

            <div>
              <h2 className="text-lg font-black text-white">Facultad</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Materias, clases vistas, parciales, horarios y promedio
              </p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-400">Promedio general</span>
                <span className="font-mono text-cyan-300">
                  {telemetry.facu.average !== null ? telemetry.facu.average : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-800/80">
                <span className="text-amber-300">
                  {telemetry.facu.finalCount} para final
                </span>
                <span className="text-emerald-400">
                  {telemetry.facu.approvedCount} aprobadas
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="w-full duo-btn-purple text-white font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
          >
            <span>Abrir Facultad</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
        )}

        {/* MODULE 7: PROYECTOS TECH & LABURO (Opcional) */}
        {isEnabled('proyectos') && (
        <div
          onClick={() => onSelectModule('proyectos')}
          className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-sky-950/25 border-sky-500/40 hover:border-sky-400 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-sky-500/20 border border-sky-500/50 text-sky-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Code2 className="w-6 h-6" />
              </div>

              {telemetry.proyectos.openBugs > 0 ? (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-rose-950/80 text-rose-300 border border-rose-700/60">
                  🐛 {telemetry.proyectos.openBugs} {telemetry.proyectos.openBugs === 1 ? 'bug' : 'bugs'}
                </span>
              ) : (
                <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-sky-950/80 text-sky-300 border border-sky-700/60">
                  🔥 {telemetry.proyectos.inFocus}/{telemetry.proyectos.wipLimit} foco
                </span>
              )}
            </div>

            <div>
              <h2 className="text-lg font-black text-white">Proyectos Tech & Laburo</h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Centro de mando propio + clientes: ¿en qué quedé?, bugs y ficha técnica
              </p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-400">En foco ahora</span>
                <span
                  className={`font-mono ${
                    telemetry.proyectos.inFocus > telemetry.proyectos.wipLimit
                      ? 'text-amber-300'
                      : 'text-sky-300'
                  }`}
                >
                  {telemetry.proyectos.inFocus} / {telemetry.proyectos.wipLimit} ({telemetry.proyectos.totalActive} activos)
                </span>
              </div>
              <div className="text-[11px] font-bold text-slate-300 truncate pt-1 border-t border-slate-800/80">
                {telemetry.proyectos.topNextStep ? (
                  <>
                    <span className="text-sky-400 font-black">🧭 Próximo:</span>{' '}
                    {telemetry.proyectos.topNextStep}
                  </>
                ) : telemetry.proyectos.topProjectName ? (
                  <span className="text-slate-400">{telemetry.proyectos.topProjectName}</span>
                ) : (
                  <span className="text-slate-500">Sin proyectos cargados todavía</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="w-full duo-btn-cyan text-slate-950 font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5"
          >
            <span>Abrir Proyectos</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
        )}

        {/* ADD-ON MODULES DISCOVERY / STORE CARD */}
        <div
          onClick={onOpenModulesManager}
          className="group cursor-pointer rounded-3xl p-5 bg-slate-900/40 hover:bg-slate-900/80 border-2 border-dashed border-slate-700 hover:border-cyan-400/70 flex flex-col justify-between gap-4 transition-all"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Blocks className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-slate-800 text-cyan-300 border border-slate-700">
                {availableAddons.length > 0
                  ? `+${availableAddons.length} disponibles`
                  : 'Todos activos ✓'}
              </span>
            </div>

            <div>
              <h2 className="text-lg font-black text-white">
                {availableAddons.length > 0 ? 'Agregar Módulos' : 'Personalizar Módulos'}
              </h2>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                {availableAddons.length > 0
                  ? `Sumá módulos opcionales a tu Jarvis: ${availableAddons
                      .map((a) => a.shortLabel)
                      .join(', ')}`
                  : 'Prendé o apagá módulos opcionales sin perder tus datos'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="w-full bg-slate-800 group-hover:bg-cyan-500 text-cyan-300 group-hover:text-slate-950 font-black py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Administrar Módulos</span>
          </button>
        </div>
      </section>

      <footer className="text-center text-xs text-slate-500 font-bold flex items-center justify-center gap-1.5 pt-2">
        <CheckCircle2 className="w-4 h-4 text-cyan-500" />
        <span>
          Jarvis OS Unificado • Dump por Bloques + Backlinks Bidireccionales + Backup Total JSON
        </span>
      </footer>
    </div>
  );
};
