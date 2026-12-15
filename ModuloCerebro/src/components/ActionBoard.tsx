import React, { useState } from 'react';
import { BoardColumnId, BrainCard } from '../types';
import { BOARD_COLUMNS, BRAIN_AREAS } from '../utils/storage';
import {
  Flame,
  Calendar,
  Users,
  Bell,
  Check,
  Plus,
  Pencil,
  Trash2,
  User,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  CalendarPlus,
  CalendarCheck
} from 'lucide-react';
import { format } from 'date-fns';
import { sound } from '../utils/sound';
import { triggerBrainPop } from '../utils/confetti';

interface ActionBoardProps {
  cards: BrainCard[];
  isMobile?: boolean;
  onAddCard: (defaultCol: BoardColumnId) => void;
  onEditCard: (card: BrainCard) => void;
  onDeleteCard: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onMoveColumn: (id: string, nextCol: BoardColumnId) => void;
  onToggleSubtask: (cardId: string, subId: string) => void;
  onSendToToday: (card: BrainCard, category: 'optional' | 'mandatory') => void;
}

const COLUMN_ORDER: BoardColumnId[] = ['urgente', 'planificar', 'delegar', 'recordatorio'];

const columnIcon = (id: BoardColumnId) => {
  switch (id) {
    case 'urgente':
      return <Flame className="w-4 h-4 text-rose-400" />;
    case 'planificar':
      return <Calendar className="w-4 h-4 text-cyan-400" />;
    case 'delegar':
      return <Users className="w-4 h-4 text-amber-400" />;
    case 'recordatorio':
      return <Bell className="w-4 h-4 text-purple-400" />;
  }
};

export const ActionBoard: React.FC<ActionBoardProps> = ({
  cards,
  isMobile = false,
  onAddCard,
  onEditCard,
  onDeleteCard,
  onToggleComplete,
  onMoveColumn,
  onToggleSubtask,
  onSendToToday
}) => {
  const [mobileCol, setMobileCol] = useState<BoardColumnId>('urgente');
  const [showCompleted, setShowCompleted] = useState(false);
  const [sendPickerCardId, setSendPickerCardId] = useState<string | null>(null);
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const activeCards = cards.filter((c) => !c.completed);
  const completedCards = cards.filter((c) => c.completed);

  const renderCard = (card: BrainCard) => {
    const areaMeta = BRAIN_AREAS[card.area] || BRAIN_AREAS.personal;
    const colIndex = COLUMN_ORDER.indexOf(card.column);
    const prevCol = colIndex > 0 ? COLUMN_ORDER[colIndex - 1] : null;
    const nextCol = colIndex < COLUMN_ORDER.length - 1 ? COLUMN_ORDER[colIndex + 1] : null;

    return (
      <div
        key={card.id}
        className={`duo-card group p-3 flex flex-col gap-2 bg-slate-900/90 ${
          card.completed ? 'opacity-65 border-emerald-500/40' : ''
        }`}
      >
        <div className="flex items-start gap-2.5">
          {/* Check button */}
          <button
            type="button"
            onClick={() => {
              if (!card.completed) {
                sound.playCheck();
                triggerBrainPop();
              } else {
                sound.playClick();
              }
              onToggleComplete(card.id);
            }}
            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-all ${
              card.completed
                ? 'bg-emerald-500 text-slate-950 shadow-duo-emerald'
                : 'bg-slate-800 border-2 border-slate-600 hover:border-emerald-400 text-transparent active:scale-90'
            }`}
            title={card.completed ? 'Reabrir tarjeta' : 'Marcar completada'}
          >
            <Check className={`w-4 h-4 stroke-[3] ${card.completed ? 'opacity-100' : 'opacity-0'}`} />
          </button>

          {/* Body */}
          <div className="flex-1 min-w-0">
            <h4
              className={`font-extrabold text-xs sm:text-sm leading-snug ${
                card.completed ? 'line-through text-slate-500' : 'text-slate-100'
              }`}
            >
              {card.title}
            </h4>

            {card.description && (
              <p className="text-[11px] text-slate-400 font-medium mt-0.5 leading-snug">
                {card.description}
              </p>
            )}

            {/* Tags row */}
            <div className="flex items-center gap-1.5 flex-wrap mt-2">
              <span
                className={`text-[10px] font-black px-1.5 py-0.5 rounded-md border ${areaMeta.badgeClass}`}
              >
                {areaMeta.tag}
              </span>

              {card.person && (
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-950/70 text-amber-300 border border-amber-800/60 flex items-center gap-0.5">
                  <User className="w-2.5 h-2.5" />
                  {card.person}
                </span>
              )}

              {card.dueDate && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                  📅 {card.dueDate}
                </span>
              )}

              {card.linkedTaskDate === todayStr && (
                <span
                  className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-cyan-950/90 text-cyan-300 border border-cyan-600/70 flex items-center gap-0.5"
                  title="Sincronizada con tu Rutina de hoy"
                >
                  <CalendarCheck className="w-2.5 h-2.5" />
                  <span>En Hoy</span>
                </span>
              )}

              {card.originDate && card.linkedTaskDate !== todayStr && (
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-purple-950/80 text-purple-300 border border-purple-700/60"
                  title={`Elevada desde tu Rutina del ${card.originDate}`}
                >
                  ↑ Del {card.originDate.slice(5)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Subtasks */}
        {card.subtasks && card.subtasks.length > 0 && (
          <div className="pl-2 pt-1.5 border-t border-slate-800/80 space-y-1">
            {card.subtasks.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onToggleSubtask(card.id, s.id);
                }}
                className="w-full text-left flex items-center gap-1.5 py-0.5 hover:bg-slate-800/60 rounded px-1"
              >
                <span
                  className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                    s.done
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                      : 'bg-slate-950 border-slate-600'
                  }`}
                >
                  {s.done && <Check className="w-2.5 h-2.5 stroke-[3.5]" />}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    s.done ? 'line-through text-slate-500' : 'text-slate-300'
                  }`}
                >
                  {s.text}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Footer quick controls: Move left/right + Edit + Delete */}
        <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/70">
          <div className="flex items-center gap-1">
            {prevCol && !card.completed && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onMoveColumn(card.id, prevCol);
                }}
                className="px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-[10px] font-bold flex items-center gap-0.5"
                title={`Mover a ${prevCol}`}
              >
                <ChevronLeft className="w-3 h-3" />
                <span className="capitalize">{prevCol}</span>
              </button>
            )}
            {nextCol && !card.completed && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onMoveColumn(card.id, nextCol);
                }}
                className="px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-[10px] font-bold flex items-center gap-0.5"
                title={`Mover a ${nextCol}`}
              >
                <span className="capitalize">{nextCol}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-0.5">
            {!card.completed && card.linkedTaskDate !== todayStr && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSendPickerCardId((curr) => (curr === card.id ? null : card.id));
                }}
                className={`px-1.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-0.5 transition-colors ${
                  sendPickerCardId === card.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-cyan-950/70 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-700/60'
                }`}
                title="Enviar esta tarjeta a tu Rutina de Hoy"
              >
                <CalendarPlus className="w-3 h-3" />
                <span>Hoy</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onEditCard(card);
              }}
              className="p-1 text-slate-500 hover:text-cyan-400 rounded-lg"
              title="Editar"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onDeleteCard(card.id);
              }}
              className="p-1 text-slate-500 hover:text-rose-400 rounded-lg"
              title="Eliminar"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Picker: Send Card -> Today's Routine (Optional vs Mandatory) */}
        {sendPickerCardId === card.id && !card.completed && (
          <div className="pt-2 border-t border-cyan-500/30 flex items-center justify-between gap-1.5 flex-wrap animate-fadeIn">
            <span className="text-[10px] font-black text-cyan-300">Mandar a Hoy como:</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  sound.playCheck();
                  setSendPickerCardId(null);
                  onSendToToday(card, 'optional');
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-purple-500/30 text-purple-200 border border-purple-600/60 text-[10px] font-black"
              >
                ✨ Opcional
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playCheck();
                  setSendPickerCardId(null);
                  onSendToToday(card, 'mandatory');
                }}
                className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-200 hover:text-slate-950 border border-cyan-500/60 text-[10px] font-black"
              >
                🛡️ Obligatoria
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const columnsToRender = isMobile
    ? BOARD_COLUMNS.filter((c) => c.id === mobileCol)
    : BOARD_COLUMNS;

  return (
    <div className="flex flex-col gap-3">
      {/* Mobile Column Switcher */}
      {isMobile && (
        <div className="grid grid-cols-2 gap-1.5">
          {BOARD_COLUMNS.map((col) => {
            const count = activeCards.filter((c) => c.column === col.id).length;
            const active = mobileCol === col.id;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMobileCol(col.id);
                }}
                className={`px-2.5 py-2 rounded-2xl border-2 text-xs font-black flex items-center justify-between transition-all ${
                  active
                    ? col.pillActive
                    : 'bg-slate-900/90 border-slate-800 text-slate-300'
                }`}
              >
                <span className="truncate">{col.title.split(' ')[0]}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-black/25' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Columns Grid */}
      <div
        className={`grid gap-4 items-start ${
          isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
        }`}
      >
        {columnsToRender.map((col) => {
          const colCards = activeCards.filter((c) => c.column === col.id);
          return (
            <div
              key={col.id}
              className={`bg-slate-900/60 border-2 ${col.borderClass} rounded-3xl p-3.5 flex flex-col gap-3`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                <div className="flex items-center gap-2 min-w-0">
                  {columnIcon(col.id)}
                  <div className="min-w-0">
                    <h3 className={`text-xs font-black uppercase tracking-wider ${col.accentText}`}>
                      {col.title}
                    </h3>
                    <p className="text-[10px] text-slate-500 font-bold truncate">{col.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full border ${col.badgeClass}`}
                  >
                    {colCards.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onAddCard(col.id);
                    }}
                    className="w-7 h-7 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center border border-slate-700 active:scale-90"
                    title={`Agregar tarjeta a ${col.title}`}
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                </div>
              </div>

              {/* Cards */}
              {colCards.length === 0 ? (
                <div className="text-center py-6 border-2 border-dashed border-slate-800 rounded-2xl text-[11px] font-bold text-slate-500">
                  Columna despejada ✨
                </div>
              ) : (
                <div className="space-y-2.5">{colCards.map(renderCard)}</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Completed Toggle Drawer */}
      {completedCards.length > 0 && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowCompleted((v) => !v);
            }}
            className="text-xs font-extrabold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 px-2 py-1 rounded-xl hover:bg-slate-900/70"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {showCompleted ? 'Ocultar' : 'Ver'} completadas ({completedCards.length})
            </span>
          </button>

          {showCompleted && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 mt-2">
              {completedCards.map(renderCard)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
