import { format } from 'date-fns';
import {
  getSavedRecords,
  saveRecords,
  getTaskTemplates,
  getMicroHabitTemplates,
  createDayRecordFromTemplate,
  calculateRecordStats,
  getTodayKey
} from '../../ModuloCalendario/src/utils/storage';

export const HUB_EXTRAS_STORAGE_KEY = 'jarvis_hub_extras_v1';

export type FocusCategory = 'estudio' | 'laburo' | 'proyectos' | '3d' | 'chill';

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD
  category: FocusCategory;
  minutes: number;
  note?: string;
  createdAt: string;
}

export type FacuStatus = 'cursando' | 'final' | 'aprobada';

export interface FacuSubject {
  id: string;
  code: string;
  name: string;
  status: FacuStatus;
  classesDone: number;
  classesTotal: number;
  nextExamDate?: string; // YYYY-MM-DD
  nextExamLabel?: string; // ej. "Final Diciembre", "Parcial 2"
  notes?: string;
}

export type DailyMood = 'fire' | 'good' | 'scattered' | 'low';

export interface HubExtrasState {
  focusSessions: FocusSession[];
  facuSubjects: FacuSubject[];
  manifesto: string;
  moodByDate: Record<string, DailyMood>;
}

export const FOCUS_CATEGORIES: {
  id: FocusCategory;
  label: string;
  emoji: string;
  badgeClass: string;
  barClass: string;
}[] = [
  {
    id: 'estudio',
    label: 'Estudio',
    emoji: '📚',
    badgeClass: 'bg-violet-950 text-violet-300 border-violet-700/70',
    barClass: 'bg-violet-500'
  },
  {
    id: 'laburo',
    label: 'Laburo',
    emoji: '💻',
    badgeClass: 'bg-sky-950 text-sky-300 border-sky-700/70',
    barClass: 'bg-sky-500'
  },
  {
    id: 'proyectos',
    label: 'Proyectos',
    emoji: '🚀',
    badgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-700/70',
    barClass: 'bg-cyan-500'
  },
  {
    id: '3d',
    label: 'Impresión 3D',
    emoji: '🖨️',
    badgeClass: 'bg-orange-950 text-orange-300 border-orange-700/70',
    barClass: 'bg-orange-500'
  },
  {
    id: 'chill',
    label: 'Chill / Juego',
    emoji: '🎮',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/70',
    barClass: 'bg-emerald-500'
  }
];

export const MOOD_OPTIONS: {
  id: DailyMood;
  emoji: string;
  label: string;
  activeClass: string;
}[] = [
  {
    id: 'fire',
    emoji: '🔥',
    label: 'A full',
    activeClass: 'bg-orange-500/20 border-orange-400 text-orange-200'
  },
  {
    id: 'good',
    emoji: '🙂',
    label: 'Bien',
    activeClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
  },
  {
    id: 'scattered',
    emoji: '😐',
    label: 'Disperso',
    activeClass: 'bg-amber-500/20 border-amber-400 text-amber-200'
  },
  {
    id: 'low',
    emoji: '🌧️',
    label: 'Bajón',
    activeClass: 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
  }
];

export const createInitialHubExtras = (): HubExtrasState => ({
  focusSessions: [],
  facuSubjects: [
    {
      id: 'sub-aco',
      code: 'ACO',
      name: 'Arquitectura de Computadoras',
      status: 'final',
      classesDone: 14,
      classesTotal: 20,
      nextExamDate: '2026-12-18',
      nextExamLabel: 'Final Diciembre',
      notes: 'Repasar resúmenes propios y parciales viejos'
    },
    {
      id: 'sub-bdd',
      code: 'BDD',
      name: 'Bases de Datos',
      status: 'final',
      classesDone: 16,
      classesTotal: 20,
      nextExamDate: '2026-12-22',
      nextExamLabel: 'Final Diciembre',
      notes: 'Normalización, SQL y transacciones'
    },
    {
      id: 'sub-am1',
      code: 'AM1',
      name: 'Análisis Matemático I',
      status: 'final',
      classesDone: 8,
      classesTotal: 24,
      nextExamDate: '2027-02-15',
      nextExamLabel: 'Final Febrero',
      notes: 'Clases grabadas + guía práctica de integrales y series'
    },
    {
      id: 'sub-am2',
      code: 'AM2',
      name: 'Análisis Matemático II',
      status: 'cursando',
      classesDone: 4,
      classesTotal: 24,
      notes: 'Seguir al día con prácticos'
    },
    {
      id: 'sub-f2',
      code: 'F2',
      name: 'Física II',
      status: 'cursando',
      classesDone: 3,
      classesTotal: 20,
      notes: 'Electromagnetismo y laboratorios'
    }
  ],
  manifesto:
    'Hoy gano cumpliendo primero lo obligatorio: estudiar con foco real, cuidar mi cuerpo y avanzar en mis proyectos sin dispersarme. Si se traba algo, bajo el ruido, divido en un paso chico y arranco 15 minutos. Las recompensas se disfrutan el doble cuando el día está ganado.',
  moodByDate: {}
});

export const loadHubExtras = (): HubExtrasState => {
  try {
    const raw = localStorage.getItem(HUB_EXTRAS_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialHubExtras();
      saveHubExtras(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<HubExtrasState>;
    const fallback = createInitialHubExtras();
    return {
      focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
      facuSubjects: Array.isArray(parsed.facuSubjects)
        ? parsed.facuSubjects
        : fallback.facuSubjects,
      manifesto: typeof parsed.manifesto === 'string' ? parsed.manifesto : fallback.manifesto,
      moodByDate: parsed.moodByDate && typeof parsed.moodByDate === 'object' ? parsed.moodByDate : {}
    };
  } catch {
    return createInitialHubExtras();
  }
};

export const saveHubExtras = (state: HubExtrasState) => {
  try {
    localStorage.setItem(HUB_EXTRAS_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving hub extras', e);
  }
};

/**
 * Adds studied minutes (converted to hours step, min +1 if >= 30m or exact rounded step)
 * to today's Estudio counter task inside ModuloCalendario.
 */
export const creditStudyMinutesToCalendario = (minutes: number): boolean => {
  if (minutes < 15) return false;
  try {
    const today = getTodayKey();
    const records = getSavedRecords();
    const templates = getTaskTemplates();
    const microLabels = getMicroHabitTemplates();

    const dayRec =
      records[today] || createDayRecordFromTemplate(today, templates, microLabels);

    const studyIdx = dayRec.tasks.findIndex((t) =>
      /estud/i.test(t.title)
    );
    if (studyIdx === -1) return false;

    const hoursToAdd = Math.max(0.5, Math.round((minutes / 60) * 2) / 2);
    const updatedTasks = dayRec.tasks.map((task, idx) => {
      if (idx !== studyIdx) return task;
      if (typeof task.targetValue === 'number' && task.targetValue > 0) {
        const nextVal = Math.min(
          task.targetValue,
          Math.round(((task.currentValue || 0) + hoursToAdd) * 10) / 10
        );
        return {
          ...task,
          currentValue: nextVal,
          completed: nextVal >= task.targetValue
        };
      }
      return { ...task, completed: true };
    });

    const nextDay = calculateRecordStats({
      ...dayRec,
      tasks: updatedTasks
    });
    saveRecords({ ...records, [today]: nextDay });
    return true;
  } catch (e) {
    console.error('Error crediting study minutes to Calendario', e);
    return false;
  }
};

export const getTodayFocusTotals = (sessions: FocusSession[]): Record<FocusCategory, number> => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const totals: Record<FocusCategory, number> = {
    estudio: 0,
    laburo: 0,
    proyectos: 0,
    '3d': 0,
    chill: 0
  };
  for (const s of sessions) {
    if (s.date === today) {
      totals[s.category] = (totals[s.category] || 0) + s.minutes;
    }
  }
  return totals;
};
