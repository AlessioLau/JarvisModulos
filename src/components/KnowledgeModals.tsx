import React, { useState, useEffect } from 'react';
import { X, Hash, Save, Wallet } from 'lucide-react';
import { DumpBlock, JarvisTopic, TopicKind } from '../knowledge/types';
import { extractMoneyHint, slugify, TOPIC_KINDS } from '../knowledge/engine';
import { CategoryId, Currency, TransactionType } from '../../ModuloFinanzas/src/types';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../ModuloFinanzas/src/utils/categories';

// 1. CREATE / EDIT TOPIC MODAL
interface TopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (topic: Omit<JarvisTopic, 'id'>, existingId?: string) => void;
  initialTopic?: JarvisTopic | null;
}

const COLORS = ['#22d3ee', '#10b981', '#a855f7', '#f97316', '#f472b6', '#fbbf24', '#38bdf8', '#f43f5e'];

export const TopicModal: React.FC<TopicModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTopic
}) => {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<TopicKind>('proyecto');
  const [aliasesRaw, setAliasesRaw] = useState('');
  const [colorHex, setColorHex] = useState('#22d3ee');

  useEffect(() => {
    if (initialTopic) {
      setName(initialTopic.name);
      setKind(initialTopic.kind);
      setAliasesRaw(initialTopic.aliases.join(', '));
      setColorHex(initialTopic.colorHex);
    } else {
      setName('');
      setKind('proyecto');
      setAliasesRaw('');
      setColorHex('#22d3ee');
    }
  }, [initialTopic, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    const aliases = aliasesRaw
      .split(',')
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean);
    if (!aliases.includes(cleaned.toLowerCase())) {
      aliases.unshift(cleaned.toLowerCase());
    }

    onSave(
      {
        name: cleaned,
        slug: slugify(cleaned) || cleaned.toLowerCase(),
        kind,
        aliases,
        colorHex
      },
      initialTopic?.id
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
            <Hash className="w-5 h-5 text-cyan-400" />
            <span>{initialTopic ? 'Editar Tema / Entidad' : 'Nuevo Tema / Palabra Clave'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Nombre</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Creality Hi, Lobsan, AM1, Allende..."
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Tipo</label>
            <div className="grid grid-cols-2 gap-1.5">
              {TOPIC_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => {
                    setKind(k.id);
                    setColorHex(k.defaultColor);
                  }}
                  className={`py-1.5 px-2.5 rounded-xl text-xs font-extrabold border-2 text-left ${
                    kind === k.id
                      ? 'border-cyan-400 bg-cyan-950/60 text-white'
                      : 'border-slate-800 bg-slate-800/40 text-slate-400'
                  }`}
                >
                  {k.prefix} {k.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Palabras clave / Alias (separadas por coma)
            </label>
            <input
              type="text"
              value={aliasesRaw}
              onChange={(e) => setAliasesRaw(e.target.value)}
              placeholder="Ej: hi, boquilla hi, creality hi"
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Cada vez que escribas cualquiera de estas palabras en el Dump, se linkea solo.
            </p>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">Color</label>
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColorHex(c)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    colorHex === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full duo-btn-cyan text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Tema</span>
          </button>
        </form>
      </div>
    </div>
  );
};

// 2. QUICK CONVERT DUMP BLOCK -> FINANCE TRANSACTION MODAL
interface QuickExpenseModalProps {
  block: DumpBlock | null;
  onClose: () => void;
  onConfirm: (payload: {
    title: string;
    amount: number;
    currency: Currency;
    type: TransactionType;
    category: CategoryId;
  }) => void;
}

export const QuickExpenseFromDumpModal: React.FC<QuickExpenseModalProps> = ({
  block,
  onClose,
  onConfirm
}) => {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('ARS');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<CategoryId>('compras');

  useEffect(() => {
    if (block) {
      const hint = extractMoneyHint(block.text);
      setTitle(block.text.replace(/^[.\-x*\s]+/i, '').slice(0, 70));
      setAmount(hint.amount ? String(hint.amount) : '');
      setCurrency(hint.currency);
      setType(hint.type);
      setCategory(hint.type === 'income' ? 'freelance' : 'compras');
    }
  }, [block]);

  if (!block) return null;

  const catList = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!title.trim() || isNaN(num) || num <= 0) return;
    onConfirm({ title, amount: num, currency, type, category });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border-2 border-emerald-500/50 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            <span>Vincular Bloque a Finanzas</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategory('compras');
              }}
              className={`py-2 rounded-xl text-xs font-black border-2 ${
                type === 'expense'
                  ? 'border-rose-400 bg-rose-950/70 text-rose-200'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400'
              }`}
            >
              GASTO
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setCategory('freelance');
              }}
              className={`py-2 rounded-xl text-xs font-black border-2 ${
                type === 'income'
                  ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400'
              }`}
            >
              INGRESO
            </button>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Concepto</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
            />
          </div>

          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              min="0.01"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Monto"
              className="flex-1 bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2 text-base font-mono font-black text-white outline-none"
            />
            <div className="flex bg-slate-950 p-1 rounded-xl border-2 border-slate-800">
              {(['ARS', 'USD'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`px-3 py-1 rounded-lg text-xs font-black ${
                    currency === c ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            >
              {catList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full duo-btn-emerald text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1"
          >
            <Wallet className="w-4 h-4" />
            <span>Crear y Vincular en Finanzas</span>
          </button>
        </form>
      </div>
    </div>
  );
};
