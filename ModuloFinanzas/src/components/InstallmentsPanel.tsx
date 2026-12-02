import React from 'react';
import { Currency, InstallmentPlan } from '../types';
import { convertAmount, formatMoney } from '../utils/currency';
import { CreditCard, Plus, Trash2, Pencil, CheckCircle2, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

interface InstallmentsPanelProps {
  installments: InstallmentPlan[];
  selectedMonthKey: string;
  displayCurrency: Currency;
  exchangeRate: number;
  onAddInstallment: () => void;
  onEditInstallment: (plan: InstallmentPlan) => void;
  onDeleteInstallment: (id: string) => void;
  onPayInstallment: (plan: InstallmentPlan) => void;
}

export const InstallmentsPanel: React.FC<InstallmentsPanelProps> = ({
  installments,
  selectedMonthKey,
  displayCurrency,
  exchangeRate,
  onAddInstallment,
  onEditInstallment,
  onDeleteInstallment,
  onPayInstallment
}) => {
  const activePlans = installments.filter((p) => p.paidInstallments < p.totalInstallments);

  const monthlyCardSummary = activePlans.reduce((sum, plan) => {
    const perMonth = plan.totalAmount / plan.totalInstallments;
    return sum + convertAmount(perMonth, plan.currency, displayCurrency, exchangeRate);
  }, 0);

  const remainingDebtTotal = activePlans.reduce((sum, plan) => {
    const perMonth = plan.totalAmount / plan.totalInstallments;
    const remaining = perMonth * (plan.totalInstallments - plan.paidInstallments);
    return sum + convertAmount(remaining, plan.currency, displayCurrency, exchangeRate);
  }, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <CreditCard className="w-4 h-4 text-pink-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Cuotas & Tarjetas
          </h3>
          <span className="text-[10px] font-mono font-bold bg-pink-950/70 text-pink-300 px-2 py-0.5 rounded-full border border-pink-800/60">
            {activePlans.length} activas
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onAddInstallment();
          }}
          className="text-[11px] font-black text-pink-300 bg-pink-950/60 hover:bg-pink-900/60 border border-pink-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1 transition-all active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          <span>Nueva Compra</span>
        </button>
      </div>

      {/* Summary Strip */}
      {installments.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">
              Resumen Cuotas / Mes
            </span>
            <span className="font-mono font-black text-sm text-pink-300">
              {formatMoney(monthlyCardSummary, displayCurrency)}
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">
              Saldo Pendiente Total
            </span>
            <span className="font-mono font-black text-sm text-slate-200">
              {formatMoney(remainingDebtTotal, displayCurrency)}
            </span>
          </div>
        </div>
      )}

      {installments.length === 0 ? (
        <div className="text-center py-6 border-2 border-dashed border-slate-800 rounded-2xl text-xs text-slate-500 font-bold">
          Sin compras en cuotas activas. ¡Cero deudas en tarjeta!
        </div>
      ) : (
        <div className="space-y-2.5">
          {installments.map((plan) => {
            const perMonth = plan.totalAmount / plan.totalInstallments;
            const isFinished = plan.paidInstallments >= plan.totalInstallments;
            const paidThisMonth = plan.paidMonths.includes(selectedMonthKey);
            const pct = Math.min(
              100,
              Math.round((plan.paidInstallments / plan.totalInstallments) * 100)
            );
            const remainingCount = Math.max(0, plan.totalInstallments - plan.paidInstallments);

            return (
              <div
                key={plan.id}
                className={`duo-card group p-3.5 ${
                  isFinished
                    ? 'bg-slate-900/50 border-emerald-500/60 opacity-85'
                    : 'bg-slate-900/90 border-pink-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-pink-950/80 text-pink-300 border border-pink-700/60">
                        {plan.cardName}
                      </span>
                      <h4
                        className={`font-extrabold text-sm truncate ${
                          isFinished ? 'line-through text-slate-500' : 'text-slate-100'
                        }`}
                      >
                        {plan.title}
                      </h4>
                    </div>
                    <p className="text-[11px] font-bold text-slate-400 mt-0.5">
                      {isFinished
                        ? '¡Todas las cuotas liquidadas! 🎉'
                        : `Cuota ${plan.paidInstallments}/${plan.totalInstallments} • ${formatMoney(
                            perMonth,
                            plan.currency
                          )}/mes`}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isFinished && (
                      <button
                        type="button"
                        onClick={() => onPayInstallment(plan)}
                        className={`text-[11px] font-black px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition-all active:scale-95 ${
                          paidThisMonth
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'duo-btn-purple text-white'
                        }`}
                        title="Registrar pago de la cuota de este mes"
                      >
                        {paidThisMonth ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Paga</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Pagar cuota</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onEditInstallment(plan);
                      }}
                      className="p-1 text-slate-500 hover:text-cyan-400 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onDeleteInstallment(plan.id);
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Dots/Bar */}
                <div className="w-full bg-slate-950 rounded-full h-2.5 p-0.5 border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isFinished
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-pink-500 to-purple-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-400 mt-1.5">
                  <span>
                    Total: {formatMoney(plan.totalAmount, plan.currency)}
                  </span>
                  <span>
                    {isFinished
                      ? 'Completado'
                      : `Restan ${remainingCount} (${formatMoney(
                          remainingCount * perMonth,
                          plan.currency
                        )})`}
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
