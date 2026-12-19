import { BoardColumnId, BrainArea, BrainCard, BrainState, FilamentStockItem, Order3DStage } from '../types';
import { format } from 'date-fns';

const STORAGE_KEY = 'jarvis_cerebro_state_v1';

export const BOARD_COLUMNS: {
  id: BoardColumnId;
  title: string;
  subtitle: string;
  accentText: string;
  borderClass: string;
  badgeClass: string;
  pillActive: string;
}[] = [
  {
    id: 'urgente',
    title: 'Urgente',
    subtitle: 'Prioridad máxima hoy',
    accentText: 'text-rose-400',
    borderClass: 'border-rose-500/40',
    badgeClass: 'bg-rose-950/80 text-rose-300 border-rose-700/60',
    pillActive: 'bg-rose-500 text-white border-rose-400'
  },
  {
    id: 'planificar',
    title: 'Planificar',
    subtitle: 'Esta semana / Próximo',
    accentText: 'text-cyan-400',
    borderClass: 'border-cyan-500/40',
    badgeClass: 'bg-cyan-950/80 text-cyan-300 border-cyan-700/60',
    pillActive: 'bg-cyan-500 text-slate-950 border-cyan-400'
  },
  {
    id: 'delegar',
    title: 'Delegar / Esperando',
    subtitle: 'Depende de terceros',
    accentText: 'text-amber-400',
    borderClass: 'border-amber-500/40',
    badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-700/60',
    pillActive: 'bg-amber-500 text-slate-950 border-amber-400'
  },
  {
    id: 'recordatorio',
    title: 'Recordatorio',
    subtitle: 'No olvidar / Trámites',
    accentText: 'text-purple-400',
    borderClass: 'border-purple-500/40',
    badgeClass: 'bg-purple-950/80 text-purple-300 border-purple-700/60',
    pillActive: 'bg-purple-500 text-white border-purple-400'
  }
];

export const BRAIN_AREAS: Record<
  BrainArea,
  { id: BrainArea; label: string; tag: string; badgeClass: string; activeBtnClass: string }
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

export const ORDER_3D_STAGES: { id: Order3DStage; label: string; colorClass: string }[] = [
  { id: 'modelando', label: 'Modelando', colorClass: 'bg-indigo-950 text-indigo-300 border-indigo-700' },
  { id: 'en_cola', label: 'En cola', colorClass: 'bg-slate-800 text-slate-300 border-slate-600' },
  { id: 'imprimiendo', label: 'Imprimiendo', colorClass: 'bg-emerald-950 text-emerald-300 border-emerald-700' },
  { id: 'postproceso', label: 'Postproceso', colorClass: 'bg-amber-950 text-amber-300 border-amber-700' },
  { id: 'listo', label: 'Listo ✓', colorClass: 'bg-cyan-950 text-cyan-300 border-cyan-600' }
];

export const createInitialBrainState = (): BrainState => ({
  scratchpad: '',
  cards: [],
  printers: [],
  orders3d: [],
  notes: [],
  filamentStock: []
});

export const createDefaultFilamentStock = (): FilamentStockItem[] => [];

export const loadBrainState = (): BrainState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialBrainState();
      saveBrainState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<BrainState>;
    return {
      scratchpad: typeof parsed.scratchpad === 'string' ? parsed.scratchpad : '',
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      printers: Array.isArray(parsed.printers) ? parsed.printers : [],
      orders3d: Array.isArray(parsed.orders3d) ? parsed.orders3d : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      filamentStock: Array.isArray(parsed.filamentStock) ? parsed.filamentStock : []
    };
  } catch (e) {
    console.error('Error loading brain state', e);
    return createInitialBrainState();
  }
};

export const saveBrainState = (state: BrainState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving brain state', e);
  }
};

/**
 * Standalone-safe helper to push a 3D filament/part directly into ModuloSalud's Shopping List
 */
export const push3DItemToSaludShoppingList = (
  name: string,
  quantity: string,
  estimatedArs?: number
): boolean => {
  try {
    const key = 'jarvis_salud_state_v1';
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    const list: Array<{
      id: string;
      name: string;
      quantity?: string;
      category: string;
      checked: boolean;
      estimatedArs?: number;
    }> = Array.isArray(parsed.shoppingList) ? parsed.shoppingList : [];

    const exists = list.some(
      (i) => !i.checked && i.name.trim().toLowerCase() === name.trim().toLowerCase()
    );
    if (exists) return false;

    const updated = {
      ...parsed,
      shoppingList: [
        {
          id: `sh-3d-${Date.now()}`,
          name: name.trim(),
          quantity,
          category: 'insumos_3d',
          checked: false,
          estimatedArs
        },
        ...list
      ]
    };
    localStorage.setItem(key, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.error('Error pushing 3D item to shopping list', e);
    return false;
  }
};

// --- BIDIRECTIONAL BRIDGE: ModuloCerebro <-> ModuloCalendario ---

const CALENDAR_RECORDS_KEY = 'jarvis_daily_records_v1';
const CALENDAR_TEMPLATES_KEY = 'jarvis_daily_templates_v1';
const CALENDAR_MICRO_KEY = 'jarvis_micro_habits_v1';

const recalcDayRecord = (rec: Record<string, unknown>): Record<string, unknown> => {
  const tasks = Array.isArray(rec.tasks) ? (rec.tasks as Array<Record<string, unknown>>) : [];
  const mandatory = tasks.filter((t) => t.category === 'mandatory');
  const optional = tasks.filter((t) => t.category === 'optional');
  const completedMandatory = mandatory.filter((t) => Boolean(t.completed)).length;
  const completedOptional = optional.filter((t) => Boolean(t.completed)).length;
  const allMandatoryDone = mandatory.length > 0 && completedMandatory === mandatory.length;

  return {
    ...rec,
    allMandatoryCount: mandatory.length,
    completedMandatoryCount: completedMandatory,
    optionalCount: optional.length,
    completedOptionalCount: completedOptional,
    mandatoryCompleted: allMandatoryDone,
    unlockedRewards: allMandatoryDone
  };
};

/**
 * Sends a BrainCard into today's ModuloCalendario DayRecord (as 'optional' or 'mandatory')
 * and links them bidirectionally. Prevents duplicates if already in today.
 */
export const sendBrainCardToCalendarToday = (
  card: BrainCard,
  category: 'optional' | 'mandatory' = 'optional'
): { taskId: string; dateStr: string; alreadyExists: boolean } => {
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  try {
    const rawRecs = localStorage.getItem(CALENDAR_RECORDS_KEY);
    const records: Record<string, Record<string, unknown>> = rawRecs ? JSON.parse(rawRecs) : {};

    let dayRec = records[todayStr];
    if (!dayRec) {
      // Seed today from saved templates if today's record hasn't been opened yet
      const rawTemplates = localStorage.getItem(CALENDAR_TEMPLATES_KEY);
      const templates: Array<Record<string, unknown>> = rawTemplates ? JSON.parse(rawTemplates) : [];
      const dayOfWeek = new Date().getDay();
      const applicable = templates
        .filter((t) => {
          if (t.isOneOff) return false;
          const activeDays = t.activeDays as number[] | undefined;
          if (!activeDays || activeDays.length === 0) return true;
          return activeDays.includes(dayOfWeek);
        })
        .map((t) => ({
          ...t,
          id: `${t.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          completed: false,
          currentValue: t.hasCounter ? 0 : undefined,
          claimed: false
        }));

      const rawMicro = localStorage.getItem(CALENDAR_MICRO_KEY);
      const microLabels: string[] = rawMicro
        ? JSON.parse(rawMicro)
        : ['Creatina', 'Dientes', '10p Lectura', 'Duolingo', 'Hacer cama', 'Server Coop'];
      const microHabits = microLabels.map((label, idx) => ({
        id: `mh-${idx}-${label.toLowerCase().replace(/\s+/g, '-')}`,
        label,
        done: false
      }));

      dayRec = recalcDayRecord({
        date: todayStr,
        tasks: applicable,
        microHabits,
        note: ''
      });
    }

    const tasks = Array.isArray(dayRec.tasks) ? (dayRec.tasks as Array<Record<string, unknown>>) : [];
    const existing = tasks.find((t) => t.linkedCardId === card.id);
    if (existing) {
      return { taskId: String(existing.id), dateStr: todayStr, alreadyExists: true };
    }

    const taskId = `task-from-brain-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const icon =
      card.area === '3d'
        ? 'sparkles'
        : card.area === 'send'
        ? 'code'
        : card.area === 'facu'
        ? 'book'
        : card.area === 'salud'
        ? 'dumbbell'
        : 'check-circle';

    const newTask = {
      id: taskId,
      title: card.title,
      description: card.person
        ? `${card.description ? `${card.description} • ` : ''}👤 ${card.person}`
        : card.description,
      category,
      completed: card.completed,
      icon,
      isOneOff: true,
      area: card.area,
      subtasks: card.subtasks?.map((s) => ({ id: s.id, text: s.text, done: s.done })),
      linkedCardId: card.id
    };

    const updatedDay = recalcDayRecord({
      ...dayRec,
      tasks: [...tasks, newTask]
    });

    localStorage.setItem(
      CALENDAR_RECORDS_KEY,
      JSON.stringify({ ...records, [todayStr]: updatedDay })
    );

    return { taskId, dateStr: todayStr, alreadyExists: false };
  } catch (e) {
    console.error('Error sending BrainCard to Calendario', e);
    return { taskId: '', dateStr: todayStr, alreadyExists: false };
  }
};

/**
 * Syncs completed status and subtasks from a BrainCard to its linked Task in ModuloCalendario.
 */
export const syncBrainCardToLinkedCalendarTask = (card: BrainCard): void => {
  if (!card.linkedTaskId || !card.linkedTaskDate) return;
  try {
    const rawRecs = localStorage.getItem(CALENDAR_RECORDS_KEY);
    if (!rawRecs) return;
    const records: Record<string, Record<string, unknown>> = JSON.parse(rawRecs);
    const dayRec = records[card.linkedTaskDate];
    if (!dayRec || !Array.isArray(dayRec.tasks)) return;

    let changed = false;
    const nextTasks = (dayRec.tasks as Array<Record<string, unknown>>).map((t) => {
      if (t.id !== card.linkedTaskId && t.linkedCardId !== card.id) return t;
      changed = true;
      return {
        ...t,
        completed: card.completed,
        subtasks: card.subtasks
          ? card.subtasks.map((s) => ({ id: s.id, text: s.text, done: s.done }))
          : t.subtasks
      };
    });

    if (changed) {
      records[card.linkedTaskDate] = recalcDayRecord({ ...dayRec, tasks: nextTasks });
      localStorage.setItem(CALENDAR_RECORDS_KEY, JSON.stringify(records));
    }
  } catch (e) {
    console.error('Error syncing BrainCard to Calendar Task', e);
  }
};
