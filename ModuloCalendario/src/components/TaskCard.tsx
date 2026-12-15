import React, { useState } from 'react';
import { BrainTargetColumn, Task } from '../types';
import { TaskIcon } from './TaskIcon';
import {
  Check,
  Lock,
  Unlock,
  Plus,
  Minus,
  Trash2,
  PartyPopper,
  Pencil,
  Calendar,
  Pin,
  ChevronDown,
  ChevronUp,
  Brain,
  History,
  Link2
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { sound } from '../utils/sound';
import { triggerTaskCheckConfetti, triggerRewardUnlockConfetti } from '../utils/confetti';
import { formatActiveDays, TASK_AREAS } from '../utils/storage';

const BRAIN_COL_OPTIONS: { id: BrainTargetColumn; label: string; emoji: string; cls: string }[] = [
  { id: 'urgente', label: 'Urgente', emoji: '🔥', cls: 'hover:bg-rose-500/20 hover:text-rose-300 border-rose-700/50' },
  { id: 'planificar', label: 'Planificar', emoji: '📅', cls: 'hover:bg-cyan-500/20 hover:text-cyan-300 border-cyan-700/50' },
  { id: 'delegar', label: 'Delegar', emoji: '🤝', cls: 'hover:bg-amber-500/20 hover:text-amber-300 border-amber-700/50' },
  { id: 'recordatorio', label: 'Recordar', emoji: '🔔', cls: 'hover:bg-purple-500/20 hover:text-purple-300 border-purple-700/50' }
];

interface TaskCardProps {
  task: Task;
  onToggle: (taskId: string) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onUpdateCounter?: (taskId: string, newValue: number) => void;
  onDelete?: (taskId: string) => void;
  onEdit?: (task: Task) => void;
  onElevateToBrain?: (task: Task, column: BrainTargetColumn) => void;
  rewardsUnlocked?: boolean;
  onClaimReward?: (taskId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onToggle,
  onToggleSubtask,
  onUpdateCounter,
  onDelete,
  onEdit,
  onElevateToBrain,
  rewardsUnlocked = true,
  onClaimReward
}) => {
  const [shaking, setShaking] = useState(false);
  const [showLockedWarning, setShowLockedWarning] = useState(false);
  const [subtasksExpanded, setSubtasksExpanded] = useState(true);
  const [elevateMenuOpen, setElevateMenuOpen] = useState(false);

  const isReward = task.category === 'reward';
  const isLocked = isReward && !rewardsUnlocked;
  const areaMeta = task.area ? TASK_AREAS[task.area] : undefined;
  const subtasks = task.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.done).length;
  const canElevate = Boolean(onElevateToBrain && !isReward && !task.completed);

  let rolloverDateLabel: string | null = null;
  if (task.rolledOverFrom) {
    try {
      rolloverDateLabel = format(parseISO(task.rolledOverFrom), 'd MMM', { locale: es });
    } catch {
      rolloverDateLabel = task.rolledOverFrom;
    }
  }

  const handleCardClick = () => {
    if (isLocked) {
      sound.playLockDeny();
      setShaking(true);
      setShowLockedWarning(true);
      setTimeout(() => setShaking(false), 400);
      setTimeout(() => setShowLockedWarning(false), 2800);
      return;
    }

    if (isReward) {
      if (onClaimReward) {
        sound.playClaimReward();
        triggerRewardUnlockConfetti();
        onClaimReward(task.id);
      }
      return;
    }
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    if (!task.completed) {
      sound.playCheck();
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      triggerTaskCheckConfetti(rect.x + rect.width / 2, rect.y + rect.height / 2);
    } else {
      sound.playUncheck();
    }
    onToggle(task.id);
  };

  const handleCounterChange = (e: React.MouseEvent, delta: number) => {
    e.stopPropagation();
    if (!onUpdateCounter || task.targetValue === undefined) return;
    sound.playClick();

    const current = task.currentValue || 0;
    const nextVal = Math.max(0, Math.min(task.targetValue, current + delta));
    onUpdateCounter(task.id, nextVal);

    if (nextVal >= task.targetValue && !task.completed) {
      sound.playCheck();
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      triggerTaskCheckConfetti(rect.x + rect.width / 2, rect.y + rect.height / 2);
    }
  };

  let cardBorderColor = 'border-slate-700';
  let badgeColor = 'bg-slate-800 text-slate-300';

  if (task.category === 'mandatory') {
    cardBorderColor = task.completed ? 'border-emerald-500/70' : 'border-cyan-500/50';
    badgeColor = 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/50';
  } else if (task.category === 'optional') {
    cardBorderColor = task.completed ? 'border-purple-500/70' : 'border-indigo-500/40';
    badgeColor = 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/50';
  } else if (isReward) {
    if (isLocked) {
      cardBorderColor = 'border-amber-900/30';
      badgeColor = 'bg-amber-950/30 text-amber-500/80 border border-amber-900/40';
    } else {
      cardBorderColor = task.claimed ? 'border-emerald-500/80' : 'border-amber-400';
      badgeColor = 'bg-amber-900/40 text-amber-300 border border-amber-600/50';
    }
  }

  return (
    <div
      onClick={handleCardClick}
      className={`relative group rounded-2xl p-3.5 transition-all select-none ${
        isLocked
          ? 'duo-card-locked opacity-75 cursor-not-allowed hover:opacity-85'
          : isReward && !task.claimed
          ? 'duo-card duo-reward-unlocked bg-slate-900/90 cursor-pointer'
          : 'duo-card bg-slate-900/80'
      } ${task.completed ? 'bg-slate-900/50 opacity-90' : ''} ${
        shaking ? 'animate-shake' : ''
      } ${cardBorderColor}`}
    >
      {/* Locked Tooltip Warning */}
      {showLockedWarning && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-30 bg-rose-900/95 text-rose-100 text-xs font-bold px-3 py-1.5 rounded-xl shadow-lg border border-rose-500 flex items-center gap-1.5 animate-bounceSubtle whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 text-rose-300" />
          <span>¡Completa tus tareas obligatorias para desbloquear!</span>
        </div>
      )}

      <div className="flex items-start gap-3">
        {/* Checkbox or Lock Icon */}
        {isReward ? (
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform ${
              isLocked
                ? 'bg-slate-800/80 text-amber-500/70 border-2 border-dashed border-amber-700/50'
                : task.claimed
                ? 'bg-emerald-500 text-white shadow-duo-green'
                : 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 font-black shadow-duo-yellow hover:scale-105 active:scale-95'
            }`}
          >
            {isLocked ? (
              <Lock className="w-5 h-5" />
            ) : task.claimed ? (
              <Check className="w-5 h-5 stroke-[3]" />
            ) : (
              <Unlock className="w-5 h-5" />
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleCheckboxClick}
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
              task.completed
                ? task.category === 'mandatory'
                  ? 'bg-emerald-500 text-white shadow-duo-green scale-100'
                  : 'bg-purple-600 text-white shadow-duo-purple scale-100'
                : 'bg-slate-800 border-2 border-slate-600 hover:border-slate-400 text-transparent hover:scale-105 active:scale-95'
            }`}
            title={task.completed ? 'Marcar incompleta' : 'Marcar completada'}
          >
            <Check
              className={`w-5 h-5 stroke-[3] transition-transform ${
                task.completed ? 'scale-100' : 'scale-50 opacity-0'
              }`}
            />
          </button>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`text-slate-400 group-hover:text-cyan-400 transition-colors ${
                task.completed ? 'text-slate-500' : ''
              }`}
            >
              <TaskIcon name={task.icon} className="w-4 h-4" />
            </span>
            <h4
              className={`font-extrabold text-sm tracking-tight leading-snug ${
                task.completed ? 'line-through text-slate-500' : 'text-slate-100'
              } ${isLocked ? 'text-slate-400' : ''}`}
            >
              {task.title}
            </h4>

            {/* Area badge */}
            {areaMeta && (
              <span
                className={`text-[10px] font-black px-1.5 py-0.5 rounded-md border shrink-0 ${areaMeta.badgeClass}`}
              >
                {areaMeta.tag}
              </span>
            )}

            {/* Rollover origin badge */}
            {rolloverDateLabel && (
              <span
                className={`text-[10px] font-black px-1.5 py-0.5 rounded-md border flex items-center gap-0.5 shrink-0 ${
                  (task.rolloverCount || 1) >= 2
                    ? 'bg-orange-950/80 text-orange-300 border-orange-600/70'
                    : 'bg-indigo-950/80 text-indigo-300 border-indigo-700/70'
                }`}
                title={`Traída de días anteriores (origen: ${task.rolledOverFrom})`}
              >
                <History className="w-2.5 h-2.5" />
                <span>
                  {(task.rolloverCount || 1) >= 2
                    ? `Arrastrada ${task.rolloverCount}d (${rolloverDateLabel})`
                    : `Del ${rolloverDateLabel}`}
                </span>
              </span>
            )}

            {/* Linked to BrainCard badge */}
            {task.linkedCardId && (
              <span
                className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-purple-950/80 text-purple-300 border border-purple-700/60 flex items-center gap-0.5 shrink-0"
                title="Sincronizada en vivo con su tarjeta en Jarvis Cerebro"
              >
                <Link2 className="w-2.5 h-2.5" />
                <span>Cerebro</span>
              </span>
            )}

            {/* One-off vs recurring schedule badge */}
            {task.isOneOff ? (
              !rolloverDateLabel && !task.linkedCardId && (
                <span className="text-[10px] font-extrabold text-amber-300 bg-amber-950/70 px-1.5 py-0.5 rounded-md border border-amber-800/60 flex items-center gap-0.5 shrink-0">
                  <Pin className="w-2.5 h-2.5" />
                  <span>Puntual</span>
                </span>
              )
            ) : (
              task.activeDays &&
              task.activeDays.length > 0 &&
              task.activeDays.length < 7 && (
                <span className="text-[10px] font-extrabold text-cyan-300 bg-cyan-950/80 px-1.5 py-0.5 rounded-md border border-cyan-800/60 flex items-center gap-1 shrink-0">
                  <Calendar className="w-2.5 h-2.5 text-cyan-400" />
                  {formatActiveDays(task.activeDays)}
                </span>
              )
            )}
          </div>

          {task.description && (
            <p className="text-xs text-slate-400 truncate mt-0.5 font-medium">
              {task.description}
            </p>
          )}

          {/* Progress bar for counter-based tasks */}
          {task.hasCounter && task.targetValue && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 bg-slate-800/80 rounded-full h-2.5 overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    task.completed
                      ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(((task.currentValue || 0) / task.targetValue) * 100)
                    )}%`
                  }}
                />
              </div>
              <span className="text-[11px] font-bold text-slate-300 font-mono shrink-0">
                {task.currentValue || 0}/{task.targetValue} {task.unit || 'hs'}
              </span>
            </div>
          )}

          {/* Subtasks checklist */}
          {subtasks.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  sound.playClick();
                  setSubtasksExpanded((v) => !v);
                }}
                className="text-[10px] font-black text-slate-400 hover:text-cyan-300 flex items-center gap-1 mb-1.5"
              >
                {subtasksExpanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
                <span>
                  Subtareas ({completedSubtasks}/{subtasks.length})
                </span>
              </button>

              {subtasksExpanded && (
                <div className="space-y-1">
                  {subtasks.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!sub.done) sound.playCheck();
                        else sound.playUncheck();
                        onToggleSubtask?.(task.id, sub.id);
                      }}
                      className="w-full text-left flex items-center gap-2 py-0.5 px-1.5 rounded-lg hover:bg-slate-800/70 transition-colors"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                          sub.done
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                            : 'bg-slate-950 border-slate-600'
                        }`}
                      >
                        {sub.done && <Check className="w-2.5 h-2.5 stroke-[3.5]" />}
                      </span>
                      <span
                        className={`text-xs font-semibold leading-snug ${
                          sub.done ? 'line-through text-slate-500' : 'text-slate-300'
                        }`}
                      >
                        {sub.text}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Controls / Badges / Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {task.hasCounter && !isLocked && !task.completed && (
            <div className="flex items-center bg-slate-800/90 rounded-xl p-0.5 border border-slate-700">
              <button
                type="button"
                onClick={(e) => handleCounterChange(e, -1)}
                disabled={(task.currentValue || 0) <= 0}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => handleCounterChange(e, 1)}
                disabled={(task.currentValue || 0) >= (task.targetValue || 1)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-cyan-400 hover:text-white hover:bg-cyan-600 disabled:opacity-30"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {isReward && (
            <div className="flex flex-col items-end">
              <span
                className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-lg ${badgeColor}`}
              >
                {task.rewardDuration || 'Recompensa'}
              </span>

              {!isLocked && !task.claimed && (
                <span className="text-[10px] text-amber-400 font-bold mt-1 flex items-center gap-1 animate-pulse">
                  <PartyPopper className="w-3 h-3" /> ¡Canjear!
                </span>
              )}
              {task.claimed && (
                <span className="text-[10px] text-emerald-400 font-bold mt-1">✓ Reclamada</span>
              )}
            </div>
          )}

          {canElevate && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                setElevateMenuOpen((v) => !v);
              }}
              className={`transition-opacity p-1.5 rounded-lg ${
                elevateMenuOpen
                  ? 'opacity-100 bg-purple-500/25 text-purple-300'
                  : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-slate-500 hover:text-purple-400 hover:bg-purple-950/40'
              }`}
              title="Elevar a Jarvis Cerebro (saca del día y deja marca)"
            >
              <Brain className="w-3.5 h-3.5" />
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                onEdit(task);
              }}
              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-1.5 text-slate-500 hover:text-cyan-400 hover:bg-cyan-950/40 rounded-lg"
              title="Editar tarea"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                onDelete(task.id);
              }}
              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg"
              title="Eliminar tarea"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Quick Column Picker: Elevate Task -> ModuloCerebro */}
      {elevateMenuOpen && canElevate && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-2.5 pt-2.5 border-t border-purple-500/30 flex items-center justify-between gap-2 flex-wrap animate-fadeIn"
        >
          <span className="text-[10px] font-black uppercase text-purple-300 flex items-center gap-1">
            <Brain className="w-3 h-3" />
            <span>Elevar a Cerebro:</span>
          </span>
          <div className="flex items-center gap-1 flex-wrap">
            {BRAIN_COL_OPTIONS.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  sound.playCheck();
                  setElevateMenuOpen(false);
                  onElevateToBrain?.(task, col.id);
                }}
                className={`text-[10px] font-black px-2 py-1 rounded-lg bg-slate-950 text-slate-200 border transition-colors ${col.cls}`}
              >
                {col.emoji} {col.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
