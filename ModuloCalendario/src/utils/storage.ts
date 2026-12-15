import { BrainTargetColumn, DayRecord, MicroHabit, StreakStats, Task, TaskArea } from '../types';
import { format, subDays, parseISO, isSameDay, getDay } from 'date-fns';

export const WEEK_DAYS = [
  { id: 1, label: 'L', name: 'Lunes' },
  { id: 2, label: 'M', name: 'Martes' },
  { id: 3, label: 'M', name: 'Miércoles' },
  { id: 4, label: 'J', name: 'Jueves' },
  { id: 5, label: 'V', name: 'Viernes' },
  { id: 6, label: 'S', name: 'Sábado' },
  { id: 0, label: 'D', name: 'Domingo' }
];

export const TASK_AREAS: Record<
  TaskArea,
  { id: TaskArea; label: string; tag: string; badgeClass: string; activeBtnClass: string }
> = {
  send: {
    id: 'send',
    label: 'Laburo / Send',
    tag: '#Send',
    badgeClass: 'bg-sky-950/90 text-sky-300 border-sky-700/70',
    activeBtnClass: 'border-sky-400 bg-sky-950/70 text-sky-200'
  },
  '3d': {
    id: '3d',
    label: 'Impresión 3D',
    tag: '#3D',
    badgeClass: 'bg-orange-950/90 text-orange-300 border-orange-700/70',
    activeBtnClass: 'border-orange-400 bg-orange-950/70 text-orange-200'
  },
  facu: {
    id: 'facu',
    label: 'Facultad',
    tag: '#Facu',
    badgeClass: 'bg-violet-950/90 text-violet-300 border-violet-700/70',
    activeBtnClass: 'border-violet-400 bg-violet-950/70 text-violet-200'
  },
  proyectos: {
    id: 'proyectos',
    label: 'Proyectos',
    tag: '#Proyectos',
    badgeClass: 'bg-cyan-950/90 text-cyan-300 border-cyan-700/70',
    activeBtnClass: 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
  },
  salud: {
    id: 'salud',
    label: 'Salud / Gym',
    tag: '#Salud',
    badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-700/70',
    activeBtnClass: 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
  },
  personal: {
    id: 'personal',
    label: 'Personal',
    tag: '#Personal',
    badgeClass: 'bg-pink-950/90 text-pink-300 border-pink-700/70',
    activeBtnClass: 'border-pink-400 bg-pink-950/70 text-pink-200'
  }
};

export const DEFAULT_MICRO_HABIT_LABELS: string[] = [
  'Creatina',
  'Dientes',
  '10p Lectura',
  'Duolingo',
  'Hacer cama',
  'Server Coop'
];

export const formatActiveDays = (activeDays?: number[]): string => {
  if (!activeDays || activeDays.length === 0 || activeDays.length === 7) {
    return 'Todos los días';
  }
  if (activeDays.length === 5 && [1, 2, 3, 4, 5].every((d) => activeDays.includes(d))) {
    return 'Lun a Vie';
  }
  if (activeDays.length === 2 && [6, 0].every((d) => activeDays.includes(d))) {
    return 'Fin de semana';
  }
  const dayMap: Record<number, string> = {
    1: 'Lun',
    2: 'Mar',
    3: 'Mié',
    4: 'Jue',
    5: 'Vie',
    6: 'Sáb',
    0: 'Dom'
  };
  const sorted = [...activeDays].sort((a, b) => {
    const orderA = a === 0 ? 7 : a;
    const orderB = b === 0 ? 7 : b;
    return orderA - orderB;
  });
  return sorted.map((d) => dayMap[d]).join(', ');
};

const STORAGE_KEYS = {
  RECORDS: 'jarvis_daily_records_v1',
  TEMPLATES: 'jarvis_daily_templates_v1',
  MICRO_HABITS: 'jarvis_micro_habits_v1',
  STATS: 'jarvis_daily_stats_v1'
};

export const DEFAULT_TASK_TEMPLATES: Task[] = [
  {
    id: 'm1',
    title: 'Estudio / Programación',
    description: 'Sesión enfocada de estudio profundo',
    category: 'mandatory',
    completed: false,
    icon: 'book',
    area: 'facu',
    hasCounter: true,
    currentValue: 0,
    targetValue: 3,
    unit: 'hs',
    activeDays: [1, 2, 3, 4, 5, 6, 0]
  },
  {
    id: 'm2',
    title: 'Rutina de Gym / Ejercicio',
    description: 'Entrenamiento físico (3 días por semana)',
    category: 'mandatory',
    completed: false,
    icon: 'dumbbell',
    area: 'salud',
    hasCounter: true,
    currentValue: 0,
    targetValue: 1,
    unit: 'h',
    activeDays: [1, 3, 5]
  },
  {
    id: 'o1',
    title: 'Revisar impresoras 3D y pedidos',
    description: 'Chequear Hi y Enders produciendo',
    category: 'optional',
    completed: false,
    icon: 'sparkles',
    area: '3d',
    hasCounter: false
  },
  {
    id: 'o2',
    title: 'Anotar gastos en Jarvis Finanzas',
    description: 'Mantener al día gastos del día',
    category: 'optional',
    completed: false,
    icon: 'check-circle',
    area: 'personal',
    hasCounter: false
  },
  {
    id: 'r1',
    title: '3hs de Gaming / Videojuegos',
    description: 'Disfruta sin culpa, ¡te lo ganaste!',
    category: 'reward',
    completed: false,
    rewardDuration: '3 hs',
    claimed: false,
    icon: 'gamepad'
  },
  {
    id: 'r2',
    title: 'Ver Película o Serie',
    description: 'Capítulo o maratón relax nocturno',
    category: 'reward',
    completed: false,
    rewardDuration: '2 hs',
    claimed: false,
    icon: 'tv'
  },
  {
    id: 'r3',
    title: 'Tiempo libre / Salida relajada',
    description: 'Desconexión total de responsabilidades',
    category: 'reward',
    completed: false,
    rewardDuration: 'Libre',
    claimed: false,
    icon: 'gift'
  }
];

export const getTodayKey = (): string => {
  return format(new Date(), 'yyyy-MM-dd');
};

export const getSavedRecords = (): Record<string, DayRecord> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading records', e);
    return {};
  }
};

export const saveRecords = (records: Record<string, DayRecord>) => {
  try {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
  } catch (e) {
    console.error('Error saving records', e);
  }
};

export const getTaskTemplates = (): Task[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
    if (!raw) return DEFAULT_TASK_TEMPLATES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TASK_TEMPLATES;
  } catch {
    return DEFAULT_TASK_TEMPLATES;
  }
};

export const saveTaskTemplates = (templates: Task[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
  } catch (e) {
    console.error('Error saving templates', e);
  }
};

export const getMicroHabitTemplates = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MICRO_HABITS);
    if (!raw) return DEFAULT_MICRO_HABIT_LABELS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_MICRO_HABIT_LABELS;
  } catch {
    return DEFAULT_MICRO_HABIT_LABELS;
  }
};

export const saveMicroHabitTemplates = (labels: string[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.MICRO_HABITS, JSON.stringify(labels));
  } catch (e) {
    console.error('Error saving micro habits', e);
  }
};

export const buildMicroHabitsFromLabels = (labels: string[]): MicroHabit[] => {
  return labels.map((label, idx) => ({
    id: `mh-${idx}-${label.toLowerCase().replace(/\s+/g, '-')}`,
    label,
    done: false
  }));
};

export const createDayRecordFromTemplate = (
  dateStr: string,
  templates: Task[],
  microHabitLabels: string[] = getMicroHabitTemplates()
): DayRecord => {
  const targetDate = parseISO(dateStr);
  const dayOfWeek = getDay(targetDate);

  const applicableTemplates = templates.filter((t) => {
    if (t.isOneOff) return false;
    if (!t.activeDays || t.activeDays.length === 0) return true;
    return t.activeDays.includes(dayOfWeek);
  });

  const clonedTasks = applicableTemplates.map((t) => ({
    ...t,
    id: `${t.id}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    completed: false,
    currentValue: t.hasCounter ? 0 : undefined,
    claimed: false,
    subtasks: t.subtasks ? t.subtasks.map((s) => ({ ...s, done: false })) : undefined
  }));

  const mandatory = clonedTasks.filter((t) => t.category === 'mandatory');
  const optional = clonedTasks.filter((t) => t.category === 'optional');

  return {
    date: dateStr,
    tasks: clonedTasks,
    microHabits: buildMicroHabitsFromLabels(microHabitLabels),
    note: '',
    mandatoryCompleted: false,
    allMandatoryCount: mandatory.length,
    completedMandatoryCount: 0,
    optionalCount: optional.length,
    completedOptionalCount: 0,
    unlockedRewards: false
  };
};

export const calculateRecordStats = (record: DayRecord): DayRecord => {
  const mandatory = record.tasks.filter((t) => t.category === 'mandatory');
  const optional = record.tasks.filter((t) => t.category === 'optional');

  const completedMandatory = mandatory.filter((t) => t.completed).length;
  const completedOptional = optional.filter((t) => t.completed).length;

  const allMandatoryDone = mandatory.length > 0 && completedMandatory === mandatory.length;

  return {
    ...record,
    allMandatoryCount: mandatory.length,
    completedMandatoryCount: completedMandatory,
    optionalCount: optional.length,
    completedOptionalCount: completedOptional,
    mandatoryCompleted: allMandatoryDone,
    unlockedRewards: allMandatoryDone
  };
};

/**
 * Finds unfinished non-reward tasks from the most recent previous day (up to 7 days back)
 * that do not already exist in the current day's record (matched by normalized title).
 */
export const findRolloverTasks = (
  selectedDateStr: string,
  records: Record<string, DayRecord>,
  currentRecord: DayRecord
): { sourceDate: string | null; tasks: Task[] } => {
  const currentTitles = new Set(
    currentRecord.tasks.map((t) => t.title.trim().toLowerCase())
  );
  const selectedDate = parseISO(selectedDateStr);

  for (let i = 1; i <= 7; i++) {
    const prevDateStr = format(subDays(selectedDate, i), 'yyyy-MM-dd');
    const prevRec = records[prevDateStr];
    if (!prevRec) continue;

    // Prioritize unfinished one-off tasks, or unfinished optional/mandatory tasks not already in today
    const pending = prevRec.tasks.filter(
      (t) =>
        t.category !== 'reward' &&
        !t.completed &&
        !currentTitles.has(t.title.trim().toLowerCase())
    );

    if (pending.length > 0) {
      return { sourceDate: prevDateStr, tasks: pending };
    }
  }

  return { sourceDate: null, tasks: [] };
};

export const calculateStreak = (records: Record<string, DayRecord>): StreakStats => {
  const today = new Date();
  let currentStreak = 0;
  let bestStreak = 0;
  let totalCompletedDays = 0;

  Object.values(records).forEach((rec) => {
    if (rec.mandatoryCompleted) {
      totalCompletedDays++;
    }
  });

  let checkDate = today;
  const todayStr = format(today, 'yyyy-MM-dd');
  const todayRecord = records[todayStr];

  if (todayRecord && todayRecord.mandatoryCompleted) {
    currentStreak++;
    checkDate = subDays(today, 1);
  } else {
    checkDate = subDays(today, 1);
  }

  while (true) {
    const dStr = format(checkDate, 'yyyy-MM-dd');
    if (dStr === todayStr && todayRecord && todayRecord.mandatoryCompleted) {
      checkDate = subDays(checkDate, 1);
      continue;
    }
    const rec = records[dStr];
    if (rec && rec.mandatoryCompleted) {
      currentStreak++;
      checkDate = subDays(checkDate, 1);
    } else {
      break;
    }
  }

  const sortedDates = Object.keys(records).sort();
  let tempStreak = 0;
  let prevDate: Date | null = null;

  for (const dStr of sortedDates) {
    const rec = records[dStr];
    const currDate = parseISO(dStr);
    if (rec.mandatoryCompleted) {
      if (prevDate && isSameDay(currDate, subDays(prevDate, -1))) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
      prevDate = currDate;
      if (tempStreak > bestStreak) {
        bestStreak = tempStreak;
      }
    } else {
      tempStreak = 0;
      prevDate = null;
    }
  }

  if (currentStreak > bestStreak) {
    bestStreak = currentStreak;
  }

  return {
    currentStreak,
    bestStreak,
    totalCompletedDays,
    lastActiveDate: todayRecord && todayRecord.mandatoryCompleted ? todayStr : null
  };
};

export const seedInitialHistoryIfEmpty = () => {
  const existing = getSavedRecords();
  if (Object.keys(existing).length > 0) return;

  const records: Record<string, DayRecord> = {};
  const today = new Date();
  const templates = getTaskTemplates();
  const microLabels = getMicroHabitTemplates();

  for (let i = 4; i >= 0; i--) {
    const d = subDays(today, i);
    const dateStr = format(d, 'yyyy-MM-dd');
    const rec = createDayRecordFromTemplate(dateStr, templates, microLabels);

    if (i === 1 || i === 2) {
      rec.tasks = rec.tasks.map((t) => {
        if (t.category === 'mandatory') {
          return {
            ...t,
            completed: true,
            currentValue: t.targetValue
          };
        }
        if (t.category === 'reward') {
          return {
            ...t,
            claimed: true
          };
        }
        return t;
      });
    }

    records[dateStr] = calculateRecordStats(rec);
  }

  saveRecords(records);
};

// --- BIDIRECTIONAL BRIDGE: ModuloCalendario <-> ModuloCerebro ---

const BRAIN_STORAGE_KEY = 'jarvis_cerebro_state_v1';

/**
 * Elevates a task from ModuloCalendario into ModuloCerebro (creating or updating the linked BrainCard).
 * Returns the target BrainCard id.
 */
export const elevateTaskToBrain = (
  task: Task,
  column: BrainTargetColumn,
  originDate: string
): string => {
  try {
    const raw = localStorage.getItem(BRAIN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : { scratchpad: '', cards: [], printers: [], orders3d: [], notes: [] };
    const cards: Array<Record<string, unknown>> = Array.isArray(parsed.cards) ? parsed.cards : [];

    const mappedSubtasks = task.subtasks?.map((s) => ({
      id: s.id,
      text: s.text,
      done: s.done
    }));

    // If already linked to an existing card in Cerebro, update it & unlink from today's removed task
    if (task.linkedCardId) {
      const idx = cards.findIndex((c) => c.id === task.linkedCardId);
      if (idx >= 0) {
        cards[idx] = {
          ...cards[idx],
          title: task.title,
          description: task.description || cards[idx].description,
          column,
          area: task.area || cards[idx].area || 'personal',
          completed: false,
          subtasks: mappedSubtasks ?? cards[idx].subtasks,
          linkedTaskId: undefined,
          linkedTaskDate: undefined,
          originDate
        };
        localStorage.setItem(BRAIN_STORAGE_KEY, JSON.stringify({ ...parsed, cards }));
        return task.linkedCardId;
      }
    }

    const newCardId = `bc-from-cal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newCard = {
      id: newCardId,
      title: task.title,
      description: task.description,
      column,
      area: task.area || 'personal',
      completed: false,
      subtasks: mappedSubtasks,
      createdAt: originDate,
      originDate
    };

    localStorage.setItem(
      BRAIN_STORAGE_KEY,
      JSON.stringify({ ...parsed, cards: [newCard, ...cards] })
    );
    return newCardId;
  } catch (e) {
    console.error('Error elevating task to Brain', e);
    return `bc-err-${Date.now()}`;
  }
};

/**
 * Syncs completed status and subtasks from a ModuloCalendario Task to its linked BrainCard (if any).
 */
export const syncTaskStateToLinkedBrainCard = (task: Task): void => {
  if (!task.linkedCardId) return;
  try {
    const raw = localStorage.getItem(BRAIN_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.cards)) return;

    let changed = false;
    const nextCards = parsed.cards.map((c: Record<string, unknown>) => {
      if (c.id !== task.linkedCardId) return c;
      changed = true;
      return {
        ...c,
        completed: task.completed,
        subtasks: task.subtasks
          ? task.subtasks.map((s) => ({ id: s.id, text: s.text, done: s.done }))
          : c.subtasks
      };
    });

    if (changed) {
      localStorage.setItem(BRAIN_STORAGE_KEY, JSON.stringify({ ...parsed, cards: nextCards }));
    }
  } catch (e) {
    console.error('Error syncing task to BrainCard', e);
  }
};
