import {
  ProjectKind,
  ProjectStatus,
  ProjectsState,
  TechProject
} from './types';
import {
  calculateRecordStats,
  createDayRecordFromTemplate,
  getMicroHabitTemplates,
  getSavedRecords,
  getTaskTemplates,
  getTodayKey,
  saveRecords
} from '../../ModuloCalendario/src/utils/storage';

export const PROJECTS_STORAGE_KEY = 'jarvis_proyectos_state_v1';

export const createInitialProjectsState = (): ProjectsState => ({
  wipLimit: 3,
  projects: []
});

export const loadProjectsState = (): ProjectsState => {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return createInitialProjectsState();

    const parsed = JSON.parse(raw) as Partial<ProjectsState>;
    const wipLimit =
      typeof parsed.wipLimit === 'number' && parsed.wipLimit >= 1 && parsed.wipLimit <= 10
        ? parsed.wipLimit
        : 3;

    const projects: TechProject[] = Array.isArray(parsed.projects)
      ? parsed.projects.map((p) => ({
          id: p.id || `prj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: p.name || 'Proyecto sin nombre',
          code: p.code || 'PRJ',
          summary: p.summary || '',
          kind: (p.kind as ProjectKind) || 'propio',
          status: (p.status as ProjectStatus) || 'en_foco',
          clientName: p.clientName || '',
          stack: Array.isArray(p.stack) ? p.stack : [],
          lastProgress: p.lastProgress || '',
          nextStep: p.nextStep || '',
          blocker: p.blocker || '',
          repoUrl: p.repoUrl || '',
          deployUrl: p.deployUrl || '',
          localPath: p.localPath || '',
          infraSummary: p.infraSummary || '',
          techNotes: p.techNotes || '',
          links: Array.isArray(p.links) ? p.links : [],
          items: Array.isArray(p.items) ? p.items : [],
          logs: Array.isArray(p.logs) ? p.logs : [],
          estimatedHours:
            typeof p.estimatedHours === 'number' ? p.estimatedHours : undefined,
          loggedHours: typeof p.loggedHours === 'number' ? p.loggedHours : 0,
          budgetAmount: typeof p.budgetAmount === 'number' ? p.budgetAmount : undefined,
          budgetCurrency: p.budgetCurrency === 'USD' ? 'USD' : 'ARS',
          billingStatus: p.billingStatus || 'sin_cotizar',
          createdAt: p.createdAt || new Date().toISOString(),
          updatedAt: p.updatedAt || new Date().toISOString()
        }))
      : [];

    return { wipLimit, projects };
  } catch {
    return createInitialProjectsState();
  }
};

export const saveProjectsState = (state: ProjectsState) => {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving ModuloProyectos state', e);
  }
};

export const getProjectProgress = (project: TechProject): {
  done: number;
  total: number;
  pct: number;
  openBugs: number;
  openHigh: number;
} => {
  const actionable = project.items.filter((i) => i.kind !== 'idea');
  const total = actionable.length;
  const done = actionable.filter((i) => i.done).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const openBugs = project.items.filter((i) => i.kind === 'bug' && !i.done).length;
  const openHigh = project.items.filter((i) => !i.done && i.priority === 'alta').length;
  return { done, total, pct, openBugs, openHigh };
};

/**
 * Envía un próximo paso o tarea de un proyecto directo a la Rutina de hoy en ModuloCalendario.
 */
export const sendProjectTaskToTodayRoutine = (
  projectCodeOrName: string,
  taskTitle: string,
  category: 'mandatory' | 'optional' = 'optional'
): string => {
  const todayKey = getTodayKey();
  const records = getSavedRecords();
  const templates = getTaskTemplates();
  const microLabels = getMicroHabitTemplates();

  const todayRecord =
    records[todayKey] || createDayRecordFromTemplate(todayKey, templates, microLabels);

  const prefixedTitle = `[${projectCodeOrName}] ${taskTitle.trim()}`;
  const alreadyExists = todayRecord.tasks.some(
    (t) => t.title.trim().toLowerCase() === prefixedTitle.toLowerCase()
  );

  if (!alreadyExists) {
    const newTask = {
      id: `prj-task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: prefixedTitle,
      category,
      completed: false,
      icon: 'code',
      isOneOff: true
    };
    const nextTasks = [...todayRecord.tasks, newTask];
    records[todayKey] = calculateRecordStats({
      ...todayRecord,
      tasks: nextTasks
    });
    saveRecords(records);
  }

  return todayKey;
};
