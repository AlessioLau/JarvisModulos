import React from 'react';
import { Currency, RecurringExpense } from '../types';
import { convertAmount, formatMoney } from '../utils/currency';
import { FinanceIcon } from './FinanceIcon';
import { CalendarClock, Check, Plus, Trash2, Pencil } from 'lucide-react';
import { sound } from '../utils/sound';

interface SubscriptionsPanelProps {
  subscriptions: RecurringExpense[];
  selectedMonthKey: string; // 'YYYY-MM'
  displayCurrency: Currency;
  exchangeRate: number;
  onAddSubscription: () => void;
  onEditSubscription: (sub: RecurringExpense) => void;
  onDeleteSubscription: (id: string) => void;
  onTogglePaidMonth: (sub: RecurringExpense) => void;
}

export const SubscriptionsPanel: React.FC<SubscriptionsPanelProps> = ({
  subscriptions,
  selectedMonthKey,
  displayCurrency,
  exchangeRate,
  onAddSubscription,
  onEditSubscription,
  onDeleteSubscription,
  onTogglePaidMonth
}) => {
  const totalFixedDisplay = subscriptions.reduce(
    (sum, s) => sum + convertAmount(s.amount, s.currency, displayCurrency, exchangeRate),
    0
  );
  const paidCount = subscriptions.filter((s) => s.paidMonths.includes(selectedMonthKey)).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <CalendarClock className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Gastos Fijos & Suscripciones
          </h3>
          <span className="text-[10px] font-mono font-bold bg-indigo-950/70 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-800/60">
            {paidCount}/{subscriptions.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onAddSubscription();
          }}
          className="text-[11px] font-black text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1 transition-all active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          <span>Nuevo Fijo</span>
        </button>
      </div>

      {/* Total Fixed Summary Strip */}
      {subscriptions.length > 0 && (
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-slate-400 font-bold">Total fijos del mes:</span>
          <span className="font-mono font-black text-indigo-300">
            {formatMoney(totalFixedDisplay, displayCurrency)}
          </span>
        </div>
      )}

      {subscriptions.length === 0 ? (
        <div className="text-center py-6 border-2 border-dashed border-slate-800 rounded-2xl text-xs text-slate-500 font-bold">
          Sin gastos fijos. Agregá alquiler, gimnasio, internet, Spotify, etc.
        </div>
      ) : (
        <div className="space-y-2">
          {[...subscriptions]
            .sort((a, b) => a.dueDay - b.dueDay)
            .map((sub) => {
              const isPaid = sub.paidMonths.includes(selectedMonthKey);
              return (
                <div
                  key={sub.id}
                  className={`duo-card group px-3.5 py-3 flex items-center gap-3 ${
                    isPaid
                      ? 'bg-slate-900/50 border-emerald-500/50 opacity-85'
                      : 'bg-slate-900/90 border-indigo-500/40'
                  }`}
                >
                  {/* Pay Check Button */}
                  <button
                    type="button"
                    onClick={() => onTogglePaidMonth(sub)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                      isPaid
                        ? 'bg-emerald-500 text-slate-950 shadow-duo-green'
                        : 'bg-slate-800 border-2 border-slate-600 hover:border-indigo-400 text-slate-400 hover:text-indigo-300 active:scale-95'
                    }`}
                    title={
                      isPaid
                        ? 'Pagado este mes (clic para desmarcar)'
                        : 'Marcar pagado y registrar gasto en el mes'
                    }
                  >
                    {isPaid ? (
                      <Check className="w-5 h-5 stroke-[3]" />
                    ) : (
                      <FinanceIcon name={sub.icon} className="w-4 h-4" />
                    )}
                  </button>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4
                        className={`font-extrabold text-sm truncate ${
                          isPaid ? 'line-through text-slate-500' : 'text-slate-100'
                        }`}
                      >
                        {sub.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-bold mt-0.5">
                      <span className="text-slate-400">Vence día {sub.dueDay}</span>
                      <span>•</span>
                      {isPaid ? (
                        <span className="text-emerald-400">✓ Pagado este mes</span>
                      ) : (
                        <span className="text-amber-400">Pendiente</span>
                      )}
                    </div>
                  </div>

                  {/* Amount & Actions */}
                  <div className="text-right shrink-0">
                    <span className="font-mono font-black text-sm text-slate-100 block">
                      {formatMoney(sub.amount, sub.currency)}
                    </span>
                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => onTogglePaidMonth(sub)}
                        className="text-[10px] font-black text-indigo-300 hover:text-indigo-200 underline mt-0.5"
                      >
                        Pagar mes
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onEditSubscription(sub);
                      }}
                      className="p-1 text-slate-500 hover:text-cyan-400 rounded-lg"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onDeleteSubscription(sub.id);
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded-lg"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};
