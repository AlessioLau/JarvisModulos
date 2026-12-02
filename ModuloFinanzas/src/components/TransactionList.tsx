import React, { useState } from 'react';
import { Currency, Transaction } from '../types';
import { CATEGORIES } from '../utils/categories';
import { convertAmount, formatMoney } from '../utils/currency';
import { FinanceIcon } from './FinanceIcon';
import { ArrowDownLeft, ArrowUpRight, Trash2, Pencil, Plus, Receipt } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { sound } from '../utils/sound';

interface TransactionListProps {
  transactions: Transaction[];
  displayCurrency: Currency;
  exchangeRate: number;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onAddNew: (defaultType?: 'income' | 'expense') => void;
  compact?: boolean;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  displayCurrency,
  exchangeRate,
  onEdit,
  onDelete,
  onAddNew,
  compact = false
}) => {
  const [filter, setFilter] = useState<'all' | 'expense' | 'income'>('all');

  const filtered = transactions
    .filter((tx) => (filter === 'all' ? true : tx.type === filter))
    .sort((a, b) => b.date.localeCompare(a.date));

  const visibleList = compact ? filtered.slice(0, 6) : filtered;

  return (
    <div className="flex flex-col gap-3">
      {/* Header & Filter Pills */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Receipt className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Movimientos del Mes
          </h3>
          <span className="text-[10px] font-mono font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">
            {filtered.length}
          </span>
        </div>

        <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800 text-[11px] font-extrabold">
          {(['all', 'expense', 'income'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                sound.playClick();
                setFilter(tab);
              }}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                filter === tab
                  ? tab === 'income'
                    ? 'bg-emerald-500 text-slate-950'
                    : tab === 'expense'
                    ? 'bg-rose-500 text-white'
                    : 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'all' ? 'Todos' : tab === 'expense' ? 'Gastos' : 'Ingresos'}
            </button>
          ))}
        </div>
      </div>

      {/* Items */}
      {visibleList.length === 0 ? (
        <div className="text-center py-7 border-2 border-dashed border-slate-800 rounded-2xl flex flex-col items-center gap-2">
          <p className="text-xs font-bold text-slate-500">
            No hay movimientos registrados con este filtro.
          </p>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onAddNew(filter === 'income' ? 'income' : 'expense');
            }}
            className="duo-btn-cyan text-slate-950 text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span>Registrar movimiento</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {visibleList.map((tx) => {
            const cat = CATEGORIES[tx.category] || CATEGORIES.otros;
            const isIncome = tx.type === 'income';
            const converted = convertAmount(tx.amount, tx.currency, displayCurrency, exchangeRate);

            return (
              <div
                key={tx.id}
                className="duo-card group px-3.5 py-3 flex items-center gap-3 bg-slate-900/85 hover:bg-slate-900"
              >
                {/* Category Icon */}
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{
                    backgroundColor: `${cat.hex}18`,
                    borderColor: `${cat.hex}55`,
                    color: cat.hex
                  }}
                >
                  <FinanceIcon name={cat.icon} className="w-5 h-5" />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-extrabold text-sm text-slate-100 truncate">
                      {tx.title}
                    </h4>
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase border shrink-0 ${
                        tx.currency === 'USD'
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                          : 'bg-sky-950/80 text-sky-300 border-sky-800/60'
                      }`}
                    >
                      {tx.currency}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-semibold mt-0.5">
                    <span className="truncate">{cat.label}</span>
                    <span>•</span>
                    <span className="capitalize shrink-0">
                      {format(parseISO(tx.date), 'd MMM', { locale: es })}
                    </span>
                  </div>
                </div>

                {/* Amount */}
                <div className="text-right shrink-0">
                  <div
                    className={`font-black font-mono text-sm flex items-center justify-end gap-0.5 ${
                      isIncome ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isIncome ? (
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isIncome ? '+' : '-'}
                      {formatMoney(tx.amount, tx.currency)}
                    </span>
                  </div>

                  {tx.currency !== displayCurrency && (
                    <span className="text-[10px] font-mono text-slate-500 font-bold block">
                      ≈ {formatMoney(converted, displayCurrency)}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-0.5 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onEdit(tx);
                    }}
                    className="p-1.5 text-slate-500 hover:text-cyan-400 hover:bg-cyan-950/50 rounded-lg"
                    title="Editar"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onDelete(tx.id);
                    }}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/50 rounded-lg"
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
