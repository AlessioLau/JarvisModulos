import React, { useState } from 'react';
import { NotebookPen, Sparkles, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import { Task, TaskCategory } from '../types';
import { parseDumpToTasks } from '../utils/dumpParser';
import { sound } from '../utils/sound';

interface BrainDumpBoxProps {
  note: string;
  onChangeNote: (nextNote: string) => void;
  onExtractTasks: (tasks: Task[], remainingNote: string) => void;
  defaultCollapsed?: boolean;
}

export const BrainDumpBox: React.FC<BrainDumpBoxProps> = ({
  note,
  onChangeNote,
  onExtractTasks,
  defaultCollapsed = false
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [targetCat, setTargetCat] = useState<TaskCategory>('optional');
  const [feedback, setFeedback] = useState<string | null>(null);

  const hasExtractableLines = /(^|\n)[ \t]*(x[.\-_]|X[.\-_]|\.|-\.|-)\s*\S+/.test(note || '');

  const handleExtract = () => {
    const { tasks, remainingNote } = parseDumpToTasks(note || '', targetCat);
    if (tasks.length === 0) {
      sound.playLockDeny();
      setFeedback('No encontré líneas con formato .tarea, -tarea o x.tarea');
      setTimeout(() => setFeedback(null), 2600);
      return;
    }

    sound.playUnlockRewards();
    onExtractTasks(tasks, remainingNote);
    setFeedback(
      `✓ ${tasks.length} ${tasks.length === 1 ? 'tarea extraída' : 'tareas extraídas'} y etiquetadas`
    );
    setTimeout(() => setFeedback(null), 3200);
  };

  return (
    <div className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-4 shadow-xl flex flex-col gap-3">
      {/* Header */}
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setCollapsed((c) => !c);
        }}
        className="flex items-center justify-between w-full text-left"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 flex items-center justify-center shrink-0">
            <NotebookPen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <span>Brain Dump & Notas del Día</span>
              {note.trim().length > 0 && (
                <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block" />
              )}
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Descargá ideas, minutas o pegá líneas con . / x. / -
            </p>
          </div>
        </div>
        <span className="p-1 rounded-lg bg-slate-800 text-slate-400">
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </span>
      </button>

      {!collapsed && (
        <>
          <textarea
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            rows={6}
            placeholder={
              'Tirá todo lo que tengas en la cabeza sin formato...\n\nEjemplo de extracción rápida:\n.Destapar boquilla Hi\n  .Bajar 10 grados a extrusor\nx.Reunión Sendbox 10hs\n-Terminar login autogestión'
            }
            className="w-full bg-slate-950/90 border-2 border-slate-800 focus:border-indigo-400 rounded-2xl p-3 text-xs text-slate-200 font-medium leading-relaxed placeholder:text-slate-600 outline-none resize-y transition-colors font-mono"
          />

          {/* Action Bar */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[10px] font-black">
              <span className="text-slate-500 px-1.5">Extraer a:</span>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTargetCat('optional');
                }}
                className={`px-2 py-1 rounded-lg transition-colors ${
                  targetCat === 'optional'
                    ? 'bg-purple-500/30 text-purple-200 border border-purple-500/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Pendientes
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTargetCat('mandatory');
                }}
                className={`px-2 py-1 rounded-lg transition-colors ${
                  targetCat === 'mandatory'
                    ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-500/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Obligatorias
              </button>
            </div>

            <button
              type="button"
              onClick={handleExtract}
              disabled={!hasExtractableLines}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1.5 transition-all active:scale-95 ${
                hasExtractableLines
                  ? 'duo-btn-purple text-white'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
              title="Convierte líneas con .tarea, -tarea o x.tarea en tarjetas tildables con área automática"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Extraer tareas</span>
            </button>
          </div>

          {feedback && (
            <div className="text-[11px] font-bold text-emerald-300 bg-emerald-950/50 border border-emerald-700/50 rounded-xl px-3 py-1.5 flex items-center gap-1.5 animate-fadeIn">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
};
