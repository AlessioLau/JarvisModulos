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

export const DEFAULT_MICRO_HABIT_LABELS: string[] = [];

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

export const DEFAULT_TASK_TEMPLATES: Task[] = [];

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
 * Finds unfinished one-off tasks from previous days (up to 7 days back)
 * that have NOT already been:
 *  - present in today's record (or elevated today)
 *  - completed on any newer day between the source day and selectedDateStr
 *  - elevated to Cerebro on any newer day between the source day and selectedDateStr
 *  - explicitly dismissed from rollover (rolloverDismissed)
 *  - matching a recurring habit template (so fixed habits like Gym never roll over onto rest days)
 */
export const findRolloverTasks = (
  selectedDateStr: string,
  records: Record<string, DayRecord>,
  currentRecord: DayRecord,
  recurringTemplates: Task[] = getTaskTemplates()
): { sourceDate: string | null; tasks: Task[] } => {
  const norm = (s: string) => s.trim().toLowerCase();

  // Titles already handled today or owned by recurring habit templates
  const resolvedTitles = new Set<string>([
    ...currentRecord.tasks.map((t) => norm(t.title)),
    ...(currentRecord.elevatedToBrain || []).map((e) => norm(e.title)),
    ...recurringTemplates.filter((t) => !t.isOneOff).map((t) => norm(t.title))
  ]);

  const selectedDate = parseISO(selectedDateStr);

  for (let i = 1; i <= 7; i++) {
    const prevDateStr = format(subDays(selectedDate, i), 'yyyy-MM-dd');
    const prevRec = records[prevDateStr];
    if (!prevRec) continue;

    // 1. Mark tasks elevated to Cerebro on this day as resolved (so older days won't resurrect them)
    for (const elev of prevRec.elevatedToBrain || []) {
      resolvedTitles.add(norm(elev.title));
    }

    // 2. Collect truly unfinished one-off tasks from this day that weren't resolved on a newer day
    const pending = prevRec.tasks.filter(
      (t) =>
        t.isOneOff === true &&
        t.category !== 'reward' &&
        !t.completed &&
        !t.rolloverDismissed &&
        !resolvedTitles.has(norm(t.title))
    );

    if (pending.length > 0) {
      return { sourceDate: prevDateStr, tasks: pending };
    }

    // 3. Before walking further back to older days, mark every task completed or dismissed on this day as resolved
    for (const t of prevRec.tasks) {
      if (t.completed || t.rolloverDismissed) {
        resolvedTitles.add(norm(t.title));
      }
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
  // Clean production start: do not inject mock/demo days automatically.
  return;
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

/**
 * Copies a Daily Journal note from ModuloCalendario into ModuloCerebro as a permanent BrainNote.
 */
export const promoteDailyNoteToBrainNote = (dateStr: string, content: string): boolean => {
  if (!content.trim()) return false;
  try {
    const raw = localStorage.getItem(BRAIN_STORAGE_KEY);
    const parsed = raw
      ? JSON.parse(raw)
      : { scratchpad: '', cards: [], printers: [], orders3d: [], notes: [] };
    const notes: Array<Record<string, unknown>> = Array.isArray(parsed.notes) ? parsed.notes : [];

    const firstLine = content.trim().split(/\r?\n/)[0].slice(0, 48);
    const newNote = {
      id: `note-from-day-${Date.now()}`,
      title: firstLine || `Nota del ${dateStr}`,
      content: content.trim(),
      area: 'personal',
      pinned: false,
      updatedAt: dateStr
    };

    localStorage.setItem(
      BRAIN_STORAGE_KEY,
      JSON.stringify({ ...parsed, notes: [newNote, ...notes] })
    );
    return true;
  } catch (e) {
    console.error('Error promoting daily note to Brain', e);
    return false;
  }
};
