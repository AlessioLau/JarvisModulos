import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  ShieldCheck,
  Sparkles,
  Gift,
  Calendar,
  Check,
  Save,
  Repeat,
  Pin,
  Tag,
  ListChecks,
  Trash2
} from 'lucide-react';
import { Subtask, Task, TaskArea, TaskCategory } from '../types';
import { TaskIcon } from './TaskIcon';
import { sound } from '../utils/sound';
import { TASK_AREAS, WEEK_DAYS } from '../utils/storage';

interface NewTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTask: (
    task: Omit<Task, 'id' | 'completed'>,
    saveAsTemplate: boolean,
    existingId?: string
  ) => void;
  initialTask?: Task | null;
}

const AVAILABLE_ICONS = [
  'book',
  'code',
  'dumbbell',
  'gamepad',
  'tv',
  'sparkles',
  'coffee',
  'gift',
  'music',
  'brain',
  'laptop'
];

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  isOpen,
  onClose,
  onSaveTask,
  initialTask
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('optional');
  const [isOneOff, setIsOneOff] = useState<boolean>(true);
  const [area, setArea] = useState<TaskArea | ''>('');
  const [icon, setIcon] = useState('book');
  const [hasCounter, setHasCounter] = useState(false);
  const [targetValue, setTargetValue] = useState(3);
  const [unit, setUnit] = useState('hs');
  const [rewardDuration, setRewardDuration] = useState('2 hs');
  const [activeDays, setActiveDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 0]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskText, setNewSubtaskText] = useState('');

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description || '');
      setCategory(initialTask.category);
      setIsOneOff(Boolean(initialTask.isOneOff));
      setArea(initialTask.area || '');
      setIcon(initialTask.icon);
      setHasCounter(Boolean(initialTask.hasCounter));
      setTargetValue(initialTask.targetValue || 1);
      setUnit(initialTask.unit || 'hs');
      setRewardDuration(initialTask.rewardDuration || '2 hs');
      setActiveDays(
        initialTask.activeDays && initialTask.activeDays.length > 0
          ? initialTask.activeDays
          : [1, 2, 3, 4, 5, 6, 0]
      );
      setSubtasks(initialTask.subtasks || []);
      setNewSubtaskText('');
    } else {
      setTitle('');
      setDescription('');
      setCategory('optional');
      setIsOneOff(true);
      setArea('');
      setIcon('check-circle');
      setHasCounter(false);
      setTargetValue(3);
      setUnit('hs');
      setRewardDuration('2 hs');
      setActiveDays([1, 2, 3, 4, 5, 6, 0]);
      setSubtasks([]);
      setNewSubtaskText('');
    }
  }, [initialTask, isOpen]);

  if (!isOpen) return null;

  const isEditMode = Boolean(initialTask);

  const handleToggleDay = (dayId: number) => {
    sound.playClick();
    if (activeDays.includes(dayId)) {
      if (activeDays.length === 1) return;
      setActiveDays(activeDays.filter((d) => d !== dayId));
    } else {
      setActiveDays([...activeDays, dayId]);
    }
  };

  const handleApplyPreset = (preset: 'all' | 'gym3' | 'work5' | 'weekend') => {
    sound.playClick();
    if (preset === 'all') setActiveDays([1, 2, 3, 4, 5, 6, 0]);
    else if (preset === 'gym3') setActiveDays([1, 3, 5]);
    else if (preset === 'work5') setActiveDays([1, 2, 3, 4, 5]);
    else if (preset === 'weekend') setActiveDays([6, 0]);
  };

  const handleAddSubtask = () => {
    const cleaned = newSubtaskText.trim();
    if (!cleaned) return;
    sound.playClick();
    setSubtasks([
      ...subtasks,
      { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text: cleaned, done: false }
    ]);
    setNewSubtaskText('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const effectiveOneOff = category === 'reward' ? false : isOneOff;

    sound.playCheck();
    onSaveTask(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        icon,
        area: area || undefined,
        isOneOff: effectiveOneOff,
        hasCounter: category !== 'reward' ? hasCounter : false,
        targetValue: hasCounter && category !== 'reward' ? targetValue : undefined,
        currentValue:
          initialTask?.currentValue || (hasCounter && category !== 'reward' ? 0 : undefined),
        unit: hasCounter && category !== 'reward' ? unit : undefined,
        rewardDuration: category === 'reward' ? rewardDuration : undefined,
        claimed: initialTask?.claimed || false,
        activeDays: effectiveOneOff || activeDays.length === 7 ? undefined : activeDays,
        subtasks: subtasks.length > 0 ? subtasks : undefined
      },
      !effectiveOneOff,
      initialTask?.id
    );

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            {isEditMode ? (
              <>
                <Save className="w-5 h-5 text-cyan-400 stroke-[2.5]" />
                <span>Editar Tarea / Recompensa</span>
              </>
            ) : (
              <>
                <Plus className="w-5 h-5 text-cyan-400 stroke-[3]" />
                <span>Nueva Tarea o Recompensa</span>
              </>
            )}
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Category Selector */}
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">
              Tipo de Tarea
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCategory('mandatory');
                }}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold flex flex-col items-center gap-1 border-2 transition-all ${
                  category === 'mandatory'
                    ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200'
                    : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span>Obligatoria</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCategory('optional');
                }}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold flex flex-col items-center gap-1 border-2 transition-all ${
                  category === 'optional'
                    ? 'border-purple-400 bg-purple-950/60 text-purple-200'
                    : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
                }`}
              >
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>Pendiente / Opc.</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCategory('reward');
                  setIsOneOff(false);
                  if (icon === 'book' || icon === 'code' || icon === 'check-circle') {
                    setIcon('gamepad');
                  }
                }}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold flex flex-col items-center gap-1 border-2 transition-all ${
                  category === 'reward'
                    ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                    : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
                }`}
              >
                <Gift className="w-4 h-4 text-amber-400" />
                <span>Recompensa</span>
              </button>
            </div>
          </div>

          {/* Frecuencia: Puntual vs Rutina Recurrente */}
          {category !== 'reward' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsOneOff(true);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border-2 transition-all ${
                  isOneOff
                    ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                    : 'border-slate-800 bg-slate-800/40 text-slate-400'
                }`}
              >
                <Pin className="w-3.5 h-3.5 text-amber-400" />
                <span>Puntual (Solo hoy)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsOneOff(false);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border-2 transition-all ${
                  !isOneOff
                    ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                    : 'border-slate-800 bg-slate-800/40 text-slate-400'
                }`}
              >
                <Repeat className="w-3.5 h-3.5 text-cyan-400" />
                <span>Rutina Recurrente</span>
              </button>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Título
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isOneOff
                  ? 'Ej: Destapar boquilla Hi, Terminar login autogestión...'
                  : 'Ej: 3hs de estudio o Rutina de Gym'
              }
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-2 text-sm text-slate-100 font-bold placeholder:text-slate-600 outline-none"
            />
          </div>

          {/* Area Tag Selector */}
          {category !== 'reward' && (
            <div>
              <label className="text-xs font-black text-slate-300 mb-1.5 uppercase flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                <span>Área / Contexto</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setArea('');
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border-2 transition-all ${
                    area === ''
                      ? 'border-slate-400 bg-slate-800 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-500'
                  }`}
                >
                  Sin etiqueta
                </button>
                {Object.values(TASK_AREAS).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setArea(a.id);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border-2 transition-all ${
                      area === a.id
                        ? a.activeBtnClass
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {a.tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Detalle (opcional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nota breve o referencia..."
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 outline-none"
            />
          </div>

          {/* Subtasks editor */}
          {category !== 'reward' && (
            <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800 flex flex-col gap-2">
              <label className="text-xs font-black text-slate-300 uppercase flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-purple-400" />
                <span>Subtareas ({subtasks.length})</span>
              </label>

              {subtasks.length > 0 && (
                <div className="space-y-1">
                  {subtasks.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-800 text-xs"
                    >
                      <span className="text-slate-200 font-semibold truncate">{s.text}</span>
                      <button
                        type="button"
                        onClick={() => setSubtasks(subtasks.filter((x) => x.id !== s.id))}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newSubtaskText}
                  onChange={(e) => setNewSubtaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubtask();
                    }
                  }}
                  placeholder="Agregar paso o subtarea..."
                  className="flex-1 bg-slate-900 border border-slate-700 focus:border-purple-400 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-100 outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSubtask}
                  className="px-2.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black"
                >
                  +
                </button>
              </div>
            </div>
          )}

          {/* DÍAS ACTIVOS (solo si es recurrente) */}
          {!isOneOff && (
            <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-black text-slate-200 uppercase flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <span>¿Qué días se repite?</span>
                </label>
                <span className="text-[11px] font-bold text-cyan-400 font-mono">
                  {activeDays.length === 7 ? 'Todos los días' : `${activeDays.length} días/sem`}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-2.5">
                <button
                  type="button"
                  onClick={() => handleApplyPreset('all')}
                  className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${
                    activeDays.length === 7
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60'
                      : 'bg-slate-800/80 text-slate-400 border-slate-700'
                  }`}
                >
                  Todos los días
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('gym3')}
                  className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${
                    activeDays.length === 3 && [1, 3, 5].every((d) => activeDays.includes(d))
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60'
                      : 'bg-slate-800/80 text-slate-400 border-slate-700'
                  }`}
                >
                  💪 3 días (L-M-V)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('work5')}
                  className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${
                    activeDays.length === 5 && [1, 2, 3, 4, 5].every((d) => activeDays.includes(d))
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60'
                      : 'bg-slate-800/80 text-slate-400 border-slate-700'
                  }`}
                >
                  Lun a Vie
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('weekend')}
                  className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${
                    activeDays.length === 2 && [6, 0].every((d) => activeDays.includes(d))
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60'
                      : 'bg-slate-800/80 text-slate-400 border-slate-700'
                  }`}
                >
                  Finde
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center">
                {WEEK_DAYS.map((day) => {
                  const isSelected = activeDays.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => handleToggleDay(day.id)}
                      className={`py-2 rounded-xl font-black text-xs transition-all flex flex-col items-center gap-0.5 border ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-duo-cyan'
                          : 'bg-slate-800 text-slate-500 border-slate-700'
                      }`}
                      title={day.name}
                    >
                      <span>{day.label}</span>
                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Icon Selector */}
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">
              Icono
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIcon(ic);
                  }}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border-2 transition-all ${
                    icon === ic
                      ? 'border-cyan-400 bg-cyan-950 text-cyan-300 scale-105'
                      : 'border-slate-800 bg-slate-800/50 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <TaskIcon name={ic} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          {/* Conditional Duration / Counter */}
          {category === 'reward' ? (
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Duración de la Recompensa
              </label>
              <input
                type="text"
                value={rewardDuration}
                onChange={(e) => setRewardDuration(e.target.value)}
                placeholder="Ej: 3 hs, 1 hora, Libre"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-slate-100 font-bold outline-none"
              />
            </div>
          ) : (
            <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hasCounter}
                  onChange={(e) => setHasCounter(e.target.checked)}
                  className="w-4 h-4 accent-cyan-500 rounded"
                />
                <span className="text-xs font-bold text-slate-200">
                  ¿Tiene contador de horas o cantidad? (ej. 3hs estudio)
                </span>
              </label>

              {hasCounter && (
                <div className="grid grid-cols-2 gap-2.5 mt-3 pt-2.5 border-t border-slate-800/60">
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">Meta</span>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={targetValue}
                      onChange={(e) => setTargetValue(parseInt(e.target.value) || 1)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-bold text-slate-100 outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 block mb-1">Unidad</span>
                    <input
                      type="text"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="hs, clases, vasos"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-bold text-slate-100 outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="w-full duo-btn-cyan text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1 active:scale-95"
          >
            {isEditMode ? (
              <>
                <Save className="w-5 h-5" />
                <span>Guardar Cambios</span>
              </>
            ) : (
              <>
                <Plus className="w-5 h-5 stroke-[3]" />
                <span>{isOneOff ? 'Agregar solo a este día' : 'Agregar a la Rutina'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
