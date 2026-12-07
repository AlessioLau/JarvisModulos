import React from 'react';
import { BrainNote } from '../types';
import { BRAIN_AREAS } from '../utils/storage';
import { BookMarked, Pin, Plus, Pencil, Trash2 } from 'lucide-react';
import { sound } from '../utils/sound';

interface NotesPanelProps {
  notes: BrainNote[];
  onAddNote: () => void;
  onEditNote: (note: BrainNote) => void;
  onDeleteNote: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  notes,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onTogglePin
}) => {
  const sorted = [...notes].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookMarked className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              Notas, Minutas & Links Guardados
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Referencia rápida de proyectos, reuniones, cursos e ideas
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onAddNote();
          }}
          className="duo-btn-cyan text-slate-950 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1 active:scale-95"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Nueva Nota</span>
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed border-slate-800 rounded-2xl text-xs font-bold text-slate-500">
          Todavía no guardaste notas permanentes.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {sorted.map((note) => {
            const area = BRAIN_AREAS[note.area] || BRAIN_AREAS.personal;
            return (
              <div
                key={note.id}
                className={`duo-card p-4 flex flex-col gap-2.5 ${
                  note.pinned ? 'border-cyan-500/60 bg-slate-900' : 'bg-slate-900/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`inline-block text-[10px] font-black px-1.5 py-0.5 rounded-md border mb-1 ${area.badgeClass}`}
                    >
                      {area.tag}
                    </span>
                    <h4 className="font-extrabold text-sm text-white leading-snug">{note.title}</h4>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onTogglePin(note.id);
                      }}
                      className={`p-1.5 rounded-lg ${
                        note.pinned ? 'text-cyan-400 bg-cyan-950/60' : 'text-slate-500 hover:text-cyan-300'
                      }`}
                      title={note.pinned ? 'Desfijar' : 'Fijar arriba'}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onEditNote(note);
                      }}
                      className="p-1.5 text-slate-500 hover:text-cyan-400 rounded-lg"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onDeleteNote(note.id);
                      }}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 whitespace-pre-wrap font-medium leading-relaxed break-words">
                  {note.content}
                </p>

                <span className="text-[10px] font-mono text-slate-500 mt-auto pt-1">
                  Actualizada: {note.updatedAt}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
