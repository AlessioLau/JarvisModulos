import React from 'react';
import { CategoryId, Currency, Transaction } from '../types';
import { CATEGORIES } from '../utils/categories';
import { convertAmount, formatMoney } from '../utils/currency';
import { PieChart } from 'lucide-react';

interface CategoryBreakdownChartProps {
  transactions: Transaction[];
  displayCurrency: Currency;
  exchangeRate: number;
}

export const CategoryBreakdownChart: React.FC<CategoryBreakdownChartProps> = ({
  transactions,
  displayCurrency,
  exchangeRate
}) => {
  const expenses = transactions.filter((t) => t.type === 'expense');

  const totalsByCat = expenses.reduce<Record<string, number>>((acc, tx) => {
    const val = convertAmount(tx.amount, tx.currency, displayCurrency, exchangeRate);
    acc[tx.category] = (acc[tx.category] || 0) + val;
    return acc;
  }, {});

  const sorted = Object.entries(totalsByCat)
    .map(([catId, value]) => ({
      cat: CATEGORIES[catId as CategoryId] || CATEGORIES.otros,
      value
    }))
    .sort((a, b) => b.value - a.value);

  const totalExpense = sorted.reduce((sum, item) => sum + item.value, 0);

  if (totalExpense <= 0) {
    return (
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-center">
        <PieChart className="w-7 h-7 text-slate-600 mx-auto mb-1.5" />
        <p className="text-xs font-bold text-slate-500">
          Sin gastos registrados este mes para graficar.
        </p>
      </div>
    );
  }

  // Build SVG donut segments
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <PieChart className="w-4 h-4 text-cyan-400" />
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
            Distribución de Gastos
          </h4>
        </div>
        <span className="text-[11px] font-mono font-bold text-slate-400">
          {sorted.length} categorías
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Donut SVG */}
        <div className="relative w-24 h-24 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="transparent"
              stroke="#1e293b"
              strokeWidth="14"
            />
            {sorted.map((item) => {
              const percent = item.value / totalExpense;
              const strokeDasharray = `${percent * circumference} ${circumference}`;
              const strokeDashoffset = -cumulativePercent * circumference;
              cumulativePercent += percent;

              return (
                <circle
                  key={item.cat.id}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke={item.cat.hex}
                  strokeWidth="14"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-[9px] font-black text-slate-400 uppercase">Total</span>
            <span className="text-[11px] font-black font-mono text-white leading-tight">
              {formatMoney(totalExpense, displayCurrency, true)}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 min-w-0 space-y-1.5 max-h-28 overflow-y-auto pr-1">
          {sorted.slice(0, 5).map((item) => {
            const pct = Math.round((item.value / totalExpense) * 100);
            return (
              <div key={item.cat.id} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.cat.hex }}
                  />
                  <span className="font-bold text-slate-300 truncate text-[11px]">
                    {item.cat.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 font-mono">
                  <span className="text-[10px] text-slate-400 font-bold">{pct}%</span>
                  <span className="text-[11px] font-extrabold text-slate-200">
                    {formatMoney(item.value, displayCurrency, true)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
