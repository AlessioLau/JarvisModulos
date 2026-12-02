import React, { useState, useEffect } from 'react';
import { X, Gauge, Save } from 'lucide-react';
import { BudgetLimit, CategoryId, Currency } from '../types';
import { EXPENSE_CATEGORIES } from '../utils/categories';
import { FinanceIcon } from './FinanceIcon';
import { sound } from '../utils/sound';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (budget: Omit<BudgetLimit, 'id'>, existingId?: string) => void;
  initialBudget?: BudgetLimit | null;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialBudget
}) => {
  const [category, setCategory] = useState<CategoryId>('comida');
  const [limitAmount, setLimitAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('ARS');

  useEffect(() => {
    if (initialBudget) {
      setCategory(initialBudget.category);
      setLimitAmount(String(initialBudget.limitAmount));
      setCurrency(initialBudget.currency);
    } else {
      setCategory('comida');
      setLimitAmount('');
      setCurrency('ARS');
    }
  }, [initialBudget, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(limitAmount);
    if (isNaN(num) || num <= 0) return;

    sound.playCoin();
    onSave(
      {
        category,
        limitAmount: num,
        currency
      },
      initialBudget?.id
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
            <Gauge className="w-5 h-5 text-amber-400" />
            <span>{initialBudget ? 'Editar Presupuesto' : 'Nuevo Presupuesto Mensual'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">
              Categoría a controlar
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {EXPENSE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCategory(cat.id);
                  }}
                  className={`p-2 rounded-xl border-2 text-[11px] font-extrabold flex flex-col items-center gap-1 transition-all ${
                    category === cat.id
                      ? 'border-amber-400 bg-amber-950/60 text-white'
                      : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span style={{ color: cat.hex }}>
                    <FinanceIcon name={cat.icon} className="w-4 h-4" />
                  </span>
                  <span className="truncate w-full text-center">{cat.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Tope Mensual
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="any"
                min="1"
                required
                value={limitAmount}
                onChange={(e) => setLimitAmount(e.target.value)}
                placeholder="Ej: 200000"
                className="flex-1 bg-slate-950 border-2 border-slate-800 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-base font-mono font-black text-white outline-none"
              />
              <div className="flex bg-slate-950 p-1 rounded-xl border-2 border-slate-800 shrink-0">
                {(['ARS', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrency(curr);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                      currency === curr
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full duo-btn-amber text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Presupuesto</span>
          </button>
        </form>
      </div>
    </div>
  );
};
