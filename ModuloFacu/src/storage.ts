import { FacuState, FacuSubject, ScheduleDay } from './types';

export const FACU_STORAGE_KEY = 'jarvis_facu_state_v1';

export const SCHEDULE_DAYS: { key: ScheduleDay; label: string; short: string }[] = [
  { key: 'lun', label: 'Lunes', short: 'Lun' },
  { key: 'mar', label: 'Martes', short: 'Mar' },
  { key: 'mie', label: 'Miércoles', short: 'Mié' },
  { key: 'jue', label: 'Jueves', short: 'Jue' },
  { key: 'vie', label: 'Viernes', short: 'Vie' },
  { key: 'sab', label: 'Sábado', short: 'Sáb' }
];

export const createInitialFacuState = (): FacuState => ({
  careerName: 'Ingeniería / Sistemas',
  totalCareerSubjects: 36,
  subjects: [
    {
      id: 'sub-aco',
      code: 'ACO',
      name: 'Arquitectura de Computadoras',
      yearLevel: 1,
      status: 'final',
      classesDone: 14,
      classesTotal: 20,
      nextExamDate: '2026-12-18',
      nextExamLabel: 'Final Diciembre',
      notes: 'Repasar resúmenes propios y parciales viejos',
      correlatives: 'Habilita Sistemas Operativos',
      grades: [
        { id: 'g-aco-1', label: 'Parcial 1', score: 7 },
        { id: 'g-aco-2', label: 'Parcial 2', score: 8 }
      ],
      links: []
    },
    {
      id: 'sub-bdd',
      code: 'BDD',
      name: 'Bases de Datos',
      yearLevel: 2,
      status: 'final',
      classesDone: 16,
      classesTotal: 20,
      nextExamDate: '2026-12-22',
      nextExamLabel: 'Final Diciembre',
      notes: 'Normalización, SQL, índices y transacciones',
      correlatives: 'Clave para proyectos + SQL Server',
      grades: [
        { id: 'g-bdd-1', label: 'Parcial 1', score: 8 },
        { id: 'g-bdd-2', label: 'TP SQL', score: 9 }
      ],
      links: []
    },
    {
      id: 'sub-am1',
      code: 'AM1',
      name: 'Análisis Matemático I',
      yearLevel: 1,
      status: 'final',
      classesDone: 8,
      classesTotal: 24,
      nextExamDate: '2027-02-15',
      nextExamLabel: 'Final Febrero',
      notes: 'Clases grabadas + guía práctica de derivadas, integrales y series',
      correlatives: 'Habilita AM2 y F2',
      grades: [{ id: 'g-am1-1', label: 'Regularidad', score: 6 }],
      links: []
    },
    {
      id: 'sub-am2',
      code: 'AM2',
      name: 'Análisis Matemático II',
      yearLevel: 2,
      status: 'cursando',
      classesDone: 4,
      classesTotal: 24,
      notes: 'Seguir al día con trabajos prácticos',
      correlatives: 'Requiere AM1',
      grades: [],
      links: []
    },
    {
      id: 'sub-f2',
      code: 'F2',
      name: 'Física II',
      yearLevel: 2,
      status: 'cursando',
      classesDone: 3,
      classesTotal: 20,
      notes: 'Electromagnetismo y laboratorios',
      correlatives: 'Requiere AM1 + F1',
      grades: [],
      links: []
    }
  ],
  schedule: [
    {
      id: 'sch-1',
      day: 'lun',
      startTime: '18:30',
      endTime: '21:30',
      subjectCode: 'AM2',
      room: 'Aula / Virtual'
    },
    {
      id: 'sch-2',
      day: 'mie',
      startTime: '18:30',
      endTime: '21:30',
      subjectCode: 'F2',
      room: 'Laboratorio / Aula'
    },
    {
      id: 'sch-3',
      day: 'vie',
      startTime: '18:30',
      endTime: '20:30',
      subjectCode: 'BDD',
      room: 'Consulta / Práctica'
    }
  ]
});

/**
 * Loads ModuloFacu state. If this is the first time opening ModuloFacu,
 * seamlessly migrates any previously edited subjects from jarvis_hub_extras_v1!
 */
export const loadFacuState = (): FacuState => {
  try {
    const raw = localStorage.getItem(FACU_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialFacuState();
      // Check legacy hub extras for existing subjects to migrate
      const legacyRaw = localStorage.getItem('jarvis_hub_extras_v1');
      if (legacyRaw) {
        try {
          const legacy = JSON.parse(legacyRaw);
          if (Array.isArray(legacy.facuSubjects) && legacy.facuSubjects.length > 0) {
            seed.subjects = legacy.facuSubjects.map((s: Partial<FacuSubject>, idx: number) => ({
              id: s.id || `sub-mig-${idx}`,
              code: s.code || 'MAT',
              name: s.name || 'Materia',
              yearLevel: s.yearLevel || 1,
              status: s.status || 'cursando',
              classesDone: typeof s.classesDone === 'number' ? s.classesDone : 0,
              classesTotal: typeof s.classesTotal === 'number' ? s.classesTotal : 20,
              nextExamDate: s.nextExamDate,
              nextExamLabel: s.nextExamLabel,
              notes: s.notes,
              correlatives: s.correlatives,
              grades: Array.isArray(s.grades) ? s.grades : [],
              links: Array.isArray(s.links) ? s.links : []
            }));
          }
        } catch {
          // ignore legacy parse issues
        }
      }
      saveFacuState(seed);
      return seed;
    }

    const parsed = JSON.parse(raw) as Partial<FacuState>;
    const fallback = createInitialFacuState();
    return {
      careerName: typeof parsed.careerName === 'string' ? parsed.careerName : fallback.careerName,
      totalCareerSubjects:
        typeof parsed.totalCareerSubjects === 'number' && parsed.totalCareerSubjects > 0
          ? parsed.totalCareerSubjects
          : fallback.totalCareerSubjects,
      subjects: Array.isArray(parsed.subjects)
        ? parsed.subjects.map((s) => ({
            ...s,
            grades: Array.isArray(s.grades) ? s.grades : [],
            links: Array.isArray(s.links) ? s.links : []
          }))
        : fallback.subjects,
      schedule: Array.isArray(parsed.schedule) ? parsed.schedule : fallback.schedule
    };
  } catch {
    return createInitialFacuState();
  }
};

export const saveFacuState = (state: FacuState) => {
  try {
    localStorage.setItem(FACU_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving facu state', e);
  }
};

/**
 * Calculates overall average across all recorded grades (or approved final grades).
 */
export const calculateCareerAverage = (subjects: FacuSubject[]): { avg: number | null; count: number } => {
  const scores: number[] = [];
  for (const s of subjects) {
    for (const g of s.grades || []) {
      if (typeof g.score === 'number' && g.score > 0) {
        scores.push(g.score);
      }
    }
  }
  if (scores.length === 0) return { avg: null, count: 0 };
  const sum = scores.reduce((a, b) => a + b, 0);
  return { avg: Math.round((sum / scores.length) * 100) / 100, count: scores.length };
};
