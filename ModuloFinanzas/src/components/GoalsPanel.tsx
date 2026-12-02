import React from 'react';
import { Currency, SavingsGoal } from '../types';
import { convertAmount, formatMoney } from '../utils/currency';
import { FinanceIcon } from './FinanceIcon';
import { PiggyBank, Plus, Trash2, Pencil, Trophy, Coins } from 'lucide-react';
import { sound } from '../utils/sound';

interface GoalsPanelProps {
  goals: SavingsGoal[];
  displayCurrency: Currency;
  exchangeRate: number;
  onAddGoal: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (id: string) => void;
  onDepositGoal: (goal: SavingsGoal) => void;
}

export const GoalsPanel: React.FC<GoalsPanelProps> = ({
  goals,
  displayCurrency,
  exchangeRate,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onDepositGoal
}) => {
  const totalSavedInDisplay = goals.reduce(
    (sum, g) => sum + convertAmount(g.currentAmount, g.currency, displayCurrency, exchangeRate),
    0
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <PiggyBank className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Metas de Ahorro
          </h3>
          <span className="text-[10px] font-mono font-bold bg-emerald-950/70 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-800/60">
            {formatMoney(totalSavedInDisplay, displayCurrency, true)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onAddGoal();
          }}
          className="text-[11px] font-black text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1 transition-all active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          <span>Nueva Meta</span>
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="text-center py-6 border-2 border-dashed border-slate-800 rounded-2xl text-xs text-slate-500 font-bold">
          Aún no tenés metas de ahorro. ¡Creá tu fondo de emergencia, viaje o upgrade de PC!
        </div>
      ) : (
        <div className="space-y-2.5">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const isComplete = goal.currentAmount >= goal.targetAmount;
            const missing = Math.max(0, goal.targetAmount - goal.currentAmount);

            const accentClass =
              goal.color === 'purple'
                ? 'from-purple-500 to-fuchsia-400'
                : goal.color === 'cyan'
                ? 'from-cyan-500 to-sky-400'
                : goal.color === 'amber'
                ? 'from-amber-500 to-yellow-400'
                : 'from-emerald-500 to-lime-400';

            return (
              <div
                key={goal.id}
                className={`duo-card group p-3.5 bg-slate-900/85 ${
                  isComplete ? 'border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.2)]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isComplete
                          ? 'bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 shadow-duo-yellow'
                          : 'bg-slate-800 border border-slate-700 text-emerald-400'
                      }`}
                    >
                      {isComplete ? (
                        <Trophy className="w-5 h-5" />
                      ) : (
                        <FinanceIcon name={goal.icon} className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-extrabold text-sm text-slate-100 truncate">
                          {goal.title}
                        </h4>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {goal.currency}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-slate-400">
                        {isComplete
                          ? '¡Meta alcanzada al 100%! 🎉'
                          : `Faltan ${formatMoney(missing, goal.currency)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isComplete && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onDepositGoal(goal);
                        }}
                        className="duo-btn-emerald text-slate-950 text-[11px] font-black px-2.5 py-1.5 rounded-xl flex items-center gap-1 active:scale-95"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span>Aportar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onEditGoal(goal);
                      }}
                      className="p-1 text-slate-500 hover:text-cyan-400 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      title="Editar meta"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onDeleteGoal(goal.id);
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      title="Eliminar meta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${accentClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono font-bold mt-1.5">
                  <span className="text-emerald-400">
                    {formatMoney(goal.currentAmount, goal.currency)} ({pct}%)
                  </span>
                  <span className="text-slate-400">
                    Meta: {formatMoney(goal.targetAmount, goal.currency)}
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
