import React, { useState } from 'react';
import { MicroHabit } from '../types';
import { Check, Plus, X, Zap } from 'lucide-react';
import { sound } from '../utils/sound';

interface RutinarioBarProps {
  habits: MicroHabit[];
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (label: string) => void;
  onRemoveHabit: (habitId: string, label: string) => void;
}

export const RutinarioBar: React.FC<RutinarioBarProps> = ({
  habits,
  onToggleHabit,
  onAddHabit,
  onRemoveHabit
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [editMode, setEditMode] = useState(false);

  const doneCount = habits.filter((h) => h.done).length;
  const allDone = habits.length > 0 && doneCount === habits.length;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newLabel.trim();
    if (!cleaned) return;
    sound.playCheck();
    onAddHabit(cleaned);
    setNewLabel('');
    setIsAdding(false);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Zap className={`w-3.5 h-3.5 ${allDone ? 'text-emerald-400 fill-emerald-400' : 'text-amber-400'}`} />
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-300">
            Rutinario
          </span>
          <span
            className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded-md border ${
              allDone
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {doneCount}/{habits.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setEditMode((v) => !v);
            }}
            className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors ${
              editMode
                ? 'bg-rose-950/60 text-rose-300 border-rose-700/60'
                : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200'
            }`}
          >
            {editMode ? 'Listo' : 'Editar'}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsAdding((v) => !v);
            }}
            className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-cyan-900/60 border border-slate-700 hover:border-cyan-500/50 text-cyan-400 flex items-center justify-center transition-colors"
            title="Agregar micro-hábito al Rutinario"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
          </button>
        </div>
      </div>

      {/* Micro-chips */}
      <div className="flex flex-wrap gap-1.5">
        {habits.map((h) => (
          <div key={h.id} className="relative inline-flex items-center">
            <button
              type="button"
              onClick={() => {
                if (editMode) return;
                if (!h.done) sound.playCheck();
                else sound.playUncheck();
                onToggleHabit(h.id);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 border-b-2 transition-all active:translate-y-[1px] ${
                h.done
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/60 border-b-emerald-600'
                  : 'bg-slate-800/90 text-slate-300 border border-slate-700 border-b-slate-950 hover:border-slate-500'
              } ${editMode ? 'pr-6 opacity-90' : ''}`}
            >
              <span
                className={`w-3.5 h-3.5 rounded flex items-center justify-center transition-colors ${
                  h.done ? 'bg-emerald-500 text-slate-950' : 'bg-slate-950 border border-slate-600'
                }`}
              >
                {h.done && <Check className="w-2.5 h-2.5 stroke-[3.5]" />}
              </span>
              <span className={h.done ? 'line-through opacity-85' : ''}>{h.label}</span>
            </button>

            {editMode && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onRemoveHabit(h.id, h.label);
                }}
                className="absolute right-1 p-0.5 text-rose-400 hover:text-rose-200 rounded"
                title={`Quitar "${h.label}" del rutinario`}
              >
                <X className="w-3 h-3 stroke-[3]" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Inline Add Input */}
      {isAdding && (
        <form onSubmit={handleAddSubmit} className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            autoFocus
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Ej: Tomar agua, Vitaminas..."
            className="flex-1 bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-100 outline-none"
          />
          <button
            type="submit"
            className="duo-btn-cyan text-slate-950 text-[11px] font-black px-3 py-1.5 rounded-xl"
          >
            Sumar
          </button>
        </form>
      )}
    </div>
  );
};
