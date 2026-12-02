import React from 'react';
import { BudgetLimit, Currency, Transaction } from '../types';
import { CATEGORIES } from '../utils/categories';
import { convertAmount, formatMoney } from '../utils/currency';
import { FinanceIcon } from './FinanceIcon';
import { AlertTriangle, CheckCircle2, Flame, Plus, Trash2, Pencil, Gauge } from 'lucide-react';
import { sound } from '../utils/sound';

interface BudgetPanelProps {
  budgets: BudgetLimit[];
  monthTransactions: Transaction[];
  displayCurrency: Currency;
  exchangeRate: number;
  onAddBudget: () => void;
  onEditBudget: (budget: BudgetLimit) => void;
  onDeleteBudget: (id: string) => void;
}

export const BudgetPanel: React.FC<BudgetPanelProps> = ({
  budgets,
  monthTransactions,
  displayCurrency,
  exchangeRate,
  onAddBudget,
  onEditBudget,
  onDeleteBudget
}) => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Gauge className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Presupuestos Mensuales
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onAddBudget();
          }}
          className="text-[11px] font-black text-amber-300 bg-amber-950/60 hover:bg-amber-900/60 border border-amber-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1 transition-all active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          <span>Nuevo Límite</span>
        </button>
      </div>

      {budgets.length === 0 ? (
        <div className="text-center py-6 border-2 border-dashed border-slate-800 rounded-2xl text-xs text-slate-500 font-bold">
          Sin límites configurados. Creá presupuestos para recibir alertas antes de pasarte.
        </div>
      ) : (
        <div className="space-y-2.5">
          {budgets.map((budget) => {
            const cat = CATEGORIES[budget.category] || CATEGORIES.otros;

            // Total spent in this category converted to the budget's own currency
            const spentInBudgetCurrency = monthTransactions
              .filter((t) => t.type === 'expense' && t.category === budget.category)
              .reduce(
                (sum, t) => sum + convertAmount(t.amount, t.currency, budget.currency, exchangeRate),
                0
              );

            const pct = budget.limitAmount > 0 ? Math.round((spentInBudgetCurrency / budget.limitAmount) * 100) : 0;
            const isExceeded = pct >= 100;
            const isWarning = pct >= 80 && pct < 100;
            const remaining = budget.limitAmount - spentInBudgetCurrency;

            const barColor = isExceeded
              ? 'bg-gradient-to-r from-rose-600 to-red-500 shadow-[0_0_10px_#f43f5e]'
              : isWarning
              ? 'bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_8px_#f59e0b]'
              : 'bg-gradient-to-r from-emerald-500 to-cyan-400';

            const borderColor = isExceeded
              ? 'border-rose-500/80'
              : isWarning
              ? 'border-amber-500/70'
              : 'border-slate-700/80';

            return (
              <div
                key={budget.id}
                className={`duo-card group p-3.5 bg-slate-900/85 ${borderColor}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: `${cat.hex}18`,
                        borderColor: `${cat.hex}55`,
                        color: cat.hex
                      }}
                    >
                      <FinanceIcon name={cat.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-extrabold text-sm text-slate-100 truncate">
                          {cat.label}
                        </h4>
                        {isExceeded && (
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/50 flex items-center gap-0.5 animate-pulse shrink-0">
                            <Flame className="w-2.5 h-2.5" /> Excedido
                          </span>
                        )}
                        {isWarning && (
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/50 flex items-center gap-0.5 shrink-0">
                            <AlertTriangle className="w-2.5 h-2.5" /> Cerca
                          </span>
                        )}
                        {!isExceeded && !isWarning && (
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5 shrink-0">
                            <CheckCircle2 className="w-2.5 h-2.5" /> OK
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-slate-400">
                        {isExceeded
                          ? `Te pasaste por ${formatMoney(Math.abs(remaining), budget.currency)}`
                          : `Disponible: ${formatMoney(remaining, budget.currency)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`font-mono text-xs font-black ${
                        isExceeded
                          ? 'text-rose-400'
                          : isWarning
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onEditBudget(budget);
                      }}
                      className="p-1 text-slate-500 hover:text-cyan-400 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      title="Editar presupuesto"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onDeleteBudget(budget.id);
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      title="Eliminar presupuesto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 mt-1.5">
                  <span>Gastado: {formatMoney(spentInBudgetCurrency, budget.currency)}</span>
                  <span>
                    Tope: {formatMoney(budget.limitAmount, budget.currency)}
                    {budget.currency !== displayCurrency && (
                      <span className="text-slate-500">
                        {' '}
                        (≈
                        {formatMoney(
                          convertAmount(
                            budget.limitAmount,
                            budget.currency,
                            displayCurrency,
                            exchangeRate
                          ),
                          displayCurrency,
                          true
                        )}
                        )
                      </span>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
