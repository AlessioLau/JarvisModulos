import React, { useState, useEffect } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Pin, Check } from 'lucide-react';
import { sound } from '../utils/sound';

interface DailyJournalBoxProps {
  dateStr: string;
  note: string;
  onChangeNote: (nextNote: string) => void;
  onPromoteToBrainNote?: (noteText: string) => void;
  defaultCollapsed?: boolean;
}

export const DailyJournalBox: React.FC<DailyJournalBoxProps> = ({
  dateStr,
  note,
  onChangeNote,
  onPromoteToBrainNote,
  defaultCollapsed = false
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed && !note.trim());
  const [promoted, setPromoted] = useState(false);

  // Sync collapse state when navigating across dates on mobile
  useEffect(() => {
    setCollapsed(defaultCollapsed && !note.trim());
    setPromoted(false);
  }, [dateStr, defaultCollapsed]);

  const hasContent = note.trim().length > 0;

  const handlePromote = () => {
    if (!hasContent || !onPromoteToBrainNote) return;
    sound.playCheck();
    onPromoteToBrainNote(note.trim());
    setPromoted(true);
    setTimeout(() => setPromoted(false), 2600);
  };

  return (
    <section className="bg-slate-900/80 border-2 border-slate-800 rounded-3xl p-4 shadow-lg flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setCollapsed((v) => !v);
          }}
          className="flex items-center gap-2 text-left min-w-0 flex-1"
        >
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/40 text-indigo-300 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
                Diario / Nota del Día
              </h3>
              {hasContent && (
                <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" title="Tiene nota" />
              )}
            </div>
            <p className="text-[10px] text-slate-400 font-medium truncate">
              {collapsed && hasContent
                ? note.trim()
                : 'Planes de hoy, resumen del día o notas libres'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setCollapsed((v) => !v);
          }}
          className="p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white shrink-0"
          title={collapsed ? 'Expandir diario' : 'Colapsar diario'}
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="flex flex-col gap-2 animate-fadeIn">
          <textarea
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            rows={4}
            placeholder="¿Qué planes tenés hoy? ¿Cómo estuvo el día? Escribí libremente acá — se guarda automático para esta fecha..."
            className="w-full bg-slate-950/90 border-2 border-slate-800 focus:border-indigo-400/80 rounded-2xl p-3 text-xs sm:text-[13px] font-medium text-slate-100 placeholder:text-slate-600 outline-none resize-y leading-relaxed"
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-bold text-slate-500">
              {hasContent ? `✓ Guardado en ${dateStr}` : 'Vacío hoy'}
            </span>

            {hasContent && onPromoteToBrainNote && (
              <button
                type="button"
                onClick={handlePromote}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-black border flex items-center gap-1 transition-all ${
                  promoted
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-purple-950/60 hover:bg-purple-900/70 text-purple-300 border-purple-700/60'
                }`}
                title="Copia esta nota del día como Nota Permanente en Jarvis Cerebro"
              >
                {promoted ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Guardada en Cerebro</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-3 h-3" />
                    <span>Pasar a Nota fija (Cerebro)</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
