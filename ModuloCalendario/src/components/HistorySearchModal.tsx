import React, { useState, useMemo } from 'react';
import { X, Search, Calendar, CheckCircle2, Circle, NotebookPen } from 'lucide-react';
import { DayRecord } from '../types';
import { TASK_AREAS } from '../utils/storage';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { sound } from '../utils/sound';

interface HistorySearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: Record<string, DayRecord>;
  onSelectDate: (dateStr: string) => void;
}

interface SearchHit {
  date: string;
  kind: 'task' | 'note';
  title: string;
  snippet?: string;
  completed?: boolean;
  areaTag?: string;
}

export const HistorySearchModal: React.FC<HistorySearchModalProps> = ({
  isOpen,
  onClose,
  records,
  onSelectDate
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];

    const hits: SearchHit[] = [];
    const sortedDates = Object.keys(records).sort((a, b) => b.localeCompare(a));

    for (const date of sortedDates) {
      const rec = records[date];

      // Search tasks & subtasks
      for (const task of rec.tasks) {
        const areaTag = task.area ? TASK_AREAS[task.area]?.tag : undefined;
        const subtaskMatch = task.subtasks?.find((s) => s.text.toLowerCase().includes(q));
        if (
          task.title.toLowerCase().includes(q) ||
          (task.description && task.description.toLowerCase().includes(q)) ||
          (areaTag && areaTag.toLowerCase().includes(q)) ||
          subtaskMatch
        ) {
          hits.push({
            date,
            kind: 'task',
            title: task.title,
            snippet: subtaskMatch ? `Subtarea: ${subtaskMatch.text}` : task.description,
            completed: task.completed,
            areaTag
          });
        }
      }

      // Search daily Brain Dump note
      if (rec.note && rec.note.toLowerCase().includes(q)) {
        const lines = rec.note.split(/\r?\n/);
        const matchingLine = lines.find((l) => l.toLowerCase().includes(q)) || rec.note;
        hits.push({
          date,
          kind: 'note',
          title: 'Nota / Brain Dump',
          snippet: matchingLine.trim().slice(0, 140)
        });
      }
    }

    return hits.slice(0, 40);
  }, [query, records]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <Search className="w-5 h-5 text-cyan-400" />
            <span>Buscar en todo el Historial</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscá tareas, notas o etiquetas (ej: Lobsan, Allende, webhook, #3D)..."
            className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-2xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-100 placeholder:text-slate-600 outline-none"
          />
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {query.trim().length < 2 ? (
            <div className="text-center py-8 text-xs font-bold text-slate-500">
              Escribí al menos 2 letras para buscar en todas tus tareas y Brain Dumps guardados.
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 text-xs font-bold text-slate-500">
              No se encontraron coincidencias para "{query}".
            </div>
          ) : (
            results.map((hit, i) => (
              <button
                key={`${hit.date}-${hit.kind}-${i}`}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectDate(hit.date);
                  onClose();
                }}
                className="w-full text-left bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-3 transition-all flex items-start gap-2.5"
              >
                <div className="mt-0.5 shrink-0">
                  {hit.kind === 'note' ? (
                    <NotebookPen className="w-4 h-4 text-indigo-400" />
                  ) : hit.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-500" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-100 truncate">
                      {hit.title}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-cyan-400 shrink-0 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(parseISO(hit.date), 'd MMM yyyy', { locale: es })}
                    </span>
                  </div>

                  {hit.snippet && (
                    <p className="text-[11px] text-slate-400 truncate mt-0.5 font-medium">
                      {hit.snippet}
                    </p>
                  )}

                  {hit.areaTag && (
                    <span className="inline-block mt-1 text-[10px] font-black text-cyan-300 bg-cyan-950/70 px-1.5 py-0.5 rounded border border-cyan-800/60">
                      {hit.areaTag}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
