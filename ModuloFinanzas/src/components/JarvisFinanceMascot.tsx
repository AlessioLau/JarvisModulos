import React from 'react';
import { Trophy, ShieldAlert, Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';
import { Currency } from '../types';
import { formatMoney } from '../utils/currency';

interface JarvisFinanceMascotProps {
  monthlyIncome: number;
  monthlyExpense: number;
  displayCurrency: Currency;
  exceededBudgetsCount: number;
  warningBudgetsCount: number;
  pendingBillsCount: number;
}

export const JarvisFinanceMascot: React.FC<JarvisFinanceMascotProps> = ({
  monthlyIncome,
  monthlyExpense,
  displayCurrency,
  exceededBudgetsCount,
  warningBudgetsCount,
  pendingBillsCount
}) => {
  const balance = monthlyIncome - monthlyExpense;
  const savingsRate =
    monthlyIncome > 0 ? Math.max(-100, Math.round((balance / monthlyIncome) * 100)) : 0;

  // Compute Gamified Financial Health Score (0 - 100)
  let score = 70;
  if (monthlyIncome === 0 && monthlyExpense === 0) {
    score = 80;
  } else {
    if (savingsRate >= 30) score += 25;
    else if (savingsRate >= 15) score += 15;
    else if (savingsRate > 0) score += 5;
    else score -= 25;

    score -= exceededBudgetsCount * 15;
    score -= warningBudgetsCount * 5;
  }
  score = Math.max(10, Math.min(100, score));

  let mood: 'excellent' | 'good' | 'warning' | 'danger' = 'good';
  let badge = 'SALUD FINANCIERA';
  let message = '';

  if (exceededBudgetsCount > 0 || balance < 0) {
    mood = 'danger';
    badge = 'ALERTA DE PRESUPUESTO';
    if (balance < 0) {
      message = `Atención señor: sus gastos superan los ingresos del mes por ${formatMoney(
        Math.abs(balance),
        displayCurrency
      )}. Conviene frenar gastos variables.`;
    } else {
      message = `Señor, ha superado ${exceededBudgetsCount} ${
        exceededBudgetsCount === 1 ? 'presupuesto mensual' : 'presupuestos mensuales'
      }. Revise los límites en rojo para proteger su ahorro.`;
    }
  } else if (warningBudgetsCount > 0 || pendingBillsCount > 2) {
    mood = 'warning';
    badge = 'VIGILANCIA ACTIVA';
    message =
      warningBudgetsCount > 0
        ? `Cuidado: tiene ${warningBudgetsCount} ${
            warningBudgetsCount === 1 ? 'categoría' : 'categorías'
          } por encima del 80% de su límite mensual.`
        : `Tiene ${pendingBillsCount} gastos fijos pendientes de pago este mes. ¡No deje que venzan!`;
  } else if (savingsRate >= 25 && monthlyIncome > 0) {
    mood = 'excellent';
    badge = 'MODO MAGNATE ACTIVO';
    message = `¡Impecable gestión! Está ahorrando un ${savingsRate}% de sus ingresos este mes. Ideal para impulsar sus metas en USD.`;
  } else {
    mood = 'good';
    badge = 'JARVIS FINANCE AI';
    message =
      monthlyIncome > 0
        ? `Balance positivo de ${formatMoney(
            balance,
            displayCurrency
          )} (${savingsRate}% de ahorro). Todos los sistemas financieros estables.`
        : 'Bienvenido al módulo financiero. Registre sus ingresos, gastos y cuotas para activar el análisis.';
  }

  return (
    <div className="flex items-center gap-3.5 bg-slate-900/90 border-2 border-slate-700/80 rounded-2xl p-3.5 shadow-lg relative overflow-hidden">
      {/* Ambient glow */}
      <div
        className={`absolute -right-8 -top-8 w-28 h-28 rounded-full blur-2xl pointer-events-none transition-colors duration-500 ${
          mood === 'excellent'
            ? 'bg-emerald-500/20'
            : mood === 'danger'
            ? 'bg-rose-500/20'
            : mood === 'warning'
            ? 'bg-amber-500/20'
            : 'bg-cyan-500/20'
        }`}
      />

      {/* Core Avatar */}
      <div className="relative shrink-0">
        <div
          className={`w-13 h-13 rounded-2xl flex items-center justify-center relative p-2 transition-all duration-300 ${
            mood === 'excellent'
              ? 'bg-gradient-to-tr from-emerald-500 to-lime-400 text-slate-950 shadow-duo-green animate-bounceSubtle'
              : mood === 'danger'
              ? 'bg-gradient-to-tr from-rose-600 to-orange-500 text-white shadow-duo-red'
              : mood === 'warning'
              ? 'bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 shadow-duo-yellow'
              : 'bg-gradient-to-tr from-cyan-600 to-emerald-400 text-slate-950 shadow-duo-cyan'
          }`}
          style={{ width: '3.35rem', height: '3.35rem' }}
        >
          {mood === 'excellent' ? (
            <Trophy className="w-7 h-7" />
          ) : mood === 'danger' ? (
            <ShieldAlert className="w-7 h-7" />
          ) : mood === 'warning' ? (
            <AlertTriangle className="w-6 h-6" />
          ) : (
            <TrendingUp className="w-7 h-7" />
          )}

          {/* Gamified Score Pill */}
          <div className="absolute -bottom-1.5 -right-1.5 bg-slate-950 text-emerald-400 text-[10px] font-black px-1.5 py-0.5 rounded-full border border-emerald-500/60 flex items-center gap-0.5 shadow">
            <Sparkles className="w-2.5 h-2.5" />
            <span>{score}</span>
          </div>
        </div>
      </div>

      {/* Speech Bubble */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
              mood === 'excellent'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : mood === 'danger'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : mood === 'warning'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
            }`}
          >
            {badge}
          </span>
          <span className="text-[10px] font-mono font-bold text-slate-400">
            SCORE {score}/100
          </span>
        </div>
        <p className="text-xs text-slate-200 font-bold mt-1 leading-snug">
          "{message}"
        </p>
      </div>
    </div>
  );
};
