import React, { useState, useEffect } from 'react';
import { X, Plus, Save, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { CategoryId, Currency, Transaction, TransactionType } from '../types';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/categories';
import { FinanceIcon } from './FinanceIcon';
import { sound } from '../utils/sound';
import { format } from 'date-fns';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id'>, existingId?: string) => void;
  initialTx?: Transaction | null;
  defaultType?: TransactionType;
  defaultCurrency?: Currency;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTx,
  defaultType = 'expense',
  defaultCurrency = 'ARS'
}) => {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [category, setCategory] = useState<CategoryId>('comida');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [note, setNote] = useState('');

  useEffect(() => {
    if (initialTx) {
      setType(initialTx.type);
      setTitle(initialTx.title);
      setAmount(String(initialTx.amount));
      setCurrency(initialTx.currency);
      setCategory(initialTx.category);
      setDate(initialTx.date);
      setNote(initialTx.note || '');
    } else {
      setType(defaultType);
      setTitle('');
      setAmount('');
      setCurrency(defaultCurrency);
      setCategory(defaultType === 'income' ? 'sueldo' : 'comida');
      setDate(format(new Date(), 'yyyy-MM-dd'));
      setNote('');
    }
  }, [initialTx, defaultType, defaultCurrency, isOpen]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    sound.playClick();
    setType(nextType);
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.some((c) => c.id === category)) {
      setCategory(nextList[0].id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim() || isNaN(numericAmount) || numericAmount <= 0) return;

    onSave(
      {
        title: title.trim(),
        amount: numericAmount,
        currency,
        type,
        category,
        date,
        note: note.trim() || undefined,
        sourceType: initialTx?.sourceType || 'manual'
      },
      initialTx?.id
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
            {initialTx ? (
              <>
                <Save className="w-5 h-5 text-cyan-400" />
                <span>Editar Movimiento</span>
              </>
            ) : (
              <>
                <Plus className="w-5 h-5 text-emerald-400 stroke-[3]" />
                <span>Nuevo Movimiento</span>
              </>
            )}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 border-2 transition-all ${
                type === 'expense'
                  ? 'border-rose-400 bg-rose-950/70 text-rose-200'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 text-rose-400" />
              <span>GASTO</span>
            </button>

            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 border-2 transition-all ${
                type === 'income'
                  ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
              <span>INGRESO</span>
            </button>
          </div>

          {/* Amount + Currency */}
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Monto y Moneda
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="flex-1 bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-lg font-mono font-black text-white outline-none"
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                      currency === curr
                        ? curr === 'USD'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Descripción
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'Ej: Sueldo, Pago freelance...' : 'Ej: Supermercado, Cena...'}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-sm text-slate-100 font-bold placeholder:text-slate-600 outline-none"
            />
          </div>

          {/* Category Grid */}
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">
              Categoría
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {categories.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCategory(cat.id);
                    }}
                    className={`p-2 rounded-xl border-2 text-[11px] font-extrabold flex flex-col items-center gap-1 transition-all ${
                      selected
                        ? 'border-cyan-400 bg-cyan-950/60 text-white scale-[1.02]'
                        : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span style={{ color: cat.hex }}>
                      <FinanceIcon name={cat.icon} className="w-4 h-4" />
                    </span>
                    <span className="truncate w-full text-center">{cat.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Fecha
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs text-slate-100 font-bold outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Nota (opcional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Detalle..."
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs text-slate-100 font-bold outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className={`w-full font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1 active:scale-95 ${
              type === 'income'
                ? 'duo-btn-emerald text-slate-950'
                : 'duo-btn-rose text-white'
            }`}
          >
            {initialTx ? (
              <>
                <Save className="w-4 h-4" />
                <span>Guardar Cambios</span>
              </>
            ) : (
              <>
                <Plus className="w-5 h-5 stroke-[3]" />
                <span>Registrar {type === 'income' ? 'Ingreso' : 'Gasto'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
