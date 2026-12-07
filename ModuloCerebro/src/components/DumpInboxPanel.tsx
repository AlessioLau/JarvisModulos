import React, { useState } from 'react';
import { BoardColumnId, BrainCard } from '../types';
import { parseBrainDump } from '../utils/dumpParser';
import { Brain, Sparkles, BookmarkPlus, Trash2, CheckCircle2 } from 'lucide-react';
import { sound } from '../utils/sound';
import { triggerBrainPop } from '../utils/confetti';

interface DumpInboxPanelProps {
  scratchpad: string;
  onChangeScratchpad: (val: string) => void;
  onProcessCards: (cards: BrainCard[], remainingText: string) => void;
  onSaveAsNote: (title: string, content: string) => void;
}

export const DumpInboxPanel: React.FC<DumpInboxPanelProps> = ({
  scratchpad,
  onChangeScratchpad,
  onProcessCards,
  onSaveAsNote
}) => {
  const [defaultCol, setDefaultCol] = useState<BoardColumnId>('planificar');
  const [parseAll, setParseAll] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleProcess = () => {
    if (!scratchpad.trim()) return;
    const { cards, remainingText } = parseBrainDump(scratchpad, defaultCol, parseAll);
    if (cards.length === 0) {
      setFeedback('Usá prefijo . o - al inicio de cada línea (o activá "Todas las líneas")');
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    sound.playCelebrate();
    triggerBrainPop();
    onProcessCards(cards, remainingText);
    setFeedback(
      `✓ ${cards.length} ${cards.length === 1 ? 'tarjeta creada y clasificada' : 'tarjetas creadas y clasificadas'} en el tablero`
    );
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleArchiveNote = () => {
    const trimmed = scratchpad.trim();
    if (!trimmed) return;
    const firstLine = trimmed.split(/\r?\n/)[0].replace(/^[.\-x*\s]+/i, '').slice(0, 60);
    sound.playCheck();
    onSaveAsNote(firstLine || 'Nota de Brain Dump', trimmed);
    onChangeScratchpad('');
    setFeedback('✓ Guardado en tus Notas permanentes');
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="bg-slate-900/90 border-2 border-purple-500/40 rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-500/50 text-purple-300 flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              Bandeja de Brain Dump (Descarga Mental)
            </h3>
            <p className="text-xs text-slate-400 font-medium">
              Vaciá tu cabeza sin pensar formato. Jarvis clasifica automáticamente por área y prioridad.
            </p>
          </div>
        </div>

        {scratchpad.trim().length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (confirm('¿Limpiar el borrador actual?')) {
                sound.playClick();
                onChangeScratchpad('');
              }
            }}
            className="text-xs font-bold text-slate-500 hover:text-rose-400 flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      <textarea
        value={scratchpad}
        onChange={(e) => onChangeScratchpad(e.target.value)}
        rows={8}
        placeholder={
          'Pegá o escribí acá todo lo que te aturde...\n\nEjemplos que Jarvis entiende solo:\n.Urgente arreglar error boquilla Hi\n  .Bajar 10 grados PLA\n.Esperando que Ana revise tarifa bultos\n.Acordarse cancelar suscripción IA Hostinger\n.Preparar parcial AM1 funciones'
        }
        className="w-full bg-slate-950/90 border-2 border-slate-800 focus:border-purple-400 rounded-2xl p-3.5 text-xs sm:text-sm text-slate-100 font-mono leading-relaxed placeholder:text-slate-600 outline-none resize-y"
      />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-bold">Destino por defecto:</span>
            <select
              value={defaultCol}
              onChange={(e) => setDefaultCol(e.target.value as BoardColumnId)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1 text-xs font-black text-slate-200 outline-none"
            >
              <option value="urgente">🔥 Urgente</option>
              <option value="planificar">🗓️ Planificar</option>
              <option value="delegar">🤝 Delegar</option>
              <option value="recordatorio">🔔 Recordatorio</option>
            </select>
          </div>

          <label className="flex items-center gap-1.5 cursor-pointer select-none text-xs font-bold text-slate-300">
            <input
              type="checkbox"
              checked={parseAll}
              onChange={(e) => setParseAll(e.target.checked)}
              className="w-3.5 h-3.5 accent-purple-500 rounded"
            />
            <span>Convertir todas las líneas (sin prefijo .)</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleArchiveNote}
            disabled={!scratchpad.trim()}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-extrabold flex items-center gap-1.5 border border-slate-700"
          >
            <BookmarkPlus className="w-4 h-4 text-cyan-400" />
            <span>Guardar como Nota</span>
          </button>

          <button
            type="button"
            onClick={handleProcess}
            disabled={!scratchpad.trim()}
            className="duo-btn-purple disabled:opacity-40 text-white text-xs font-black px-4 py-2 rounded-xl flex items-center gap-1.5 active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>Clasificar al Tablero</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="text-xs font-bold text-emerald-300 bg-emerald-950/50 border border-emerald-700/50 rounded-xl px-3 py-2 flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
    </div>
  );
};
