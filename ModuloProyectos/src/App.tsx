import { useMemo, useState } from 'react';
import {
  ProjectKind,
  ProjectStatus,
  ProjectsState,
  TechProject
} from './types';
import {
  getProjectProgress,
  loadProjectsState,
  saveProjectsState,
  sendProjectTaskToTodayRoutine
} from './storage';
import { NewProjectModal } from './components/NewProjectModal';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import {
  Code2,
  Plus,
  Search,
  Flame,
  AlertTriangle,
  CalendarPlus,
  ArrowRight,
  GitBranch,
  Globe,
  Bug,
  PauseCircle,
  PlayCircle,
  Rocket,
  Briefcase,
  Zap,
  Compass,
  AlertOctagon,
  Clock,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';

const STATUS_META: Record<
  ProjectStatus,
  { label: string; short: string; badgeClass: string; borderClass: string }
> = {
  en_foco: {
    label: '🔥 En Foco',
    short: 'En Foco',
    badgeClass: 'bg-sky-950 text-sky-300 border-sky-600/60',
    borderClass: 'border-sky-500/45 hover:border-sky-400'
  },
  bloqueado: {
    label: '🚧 Bloqueado',
    short: 'Bloqueado',
    badgeClass: 'bg-rose-950 text-rose-300 border-rose-700/60',
    borderClass: 'border-rose-500/45 hover:border-rose-400'
  },
  pausado: {
    label: '⏸️ Pausado',
    short: 'Pausado',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-700/60',
    borderClass: 'border-amber-500/35 hover:border-amber-400'
  },
  idea: {
    label: '💡 Idea / Backlog',
    short: 'Idea',
    badgeClass: 'bg-purple-950 text-purple-300 border-purple-700/60',
    borderClass: 'border-purple-500/35 hover:border-purple-400'
  },
  produccion: {
    label: '🚀 Producción',
    short: 'Producción',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    borderClass: 'border-emerald-500/35 hover:border-emerald-400'
  },
  archivado: {
    label: '📦 Archivado',
    short: 'Archivado',
    badgeClass: 'bg-slate-900 text-slate-400 border-slate-700',
    borderClass: 'border-slate-800 hover:border-slate-700'
  }
};

const getFreshnessInfo = (updatedAt: string): { label: string; stale: boolean } => {
  try {
    const days = differenceInCalendarDays(new Date(), parseISO(updatedAt));
    if (days <= 0) return { label: 'Hoy', stale: false };
    if (days === 1) return { label: 'Ayer', stale: false };
    if (days >= 7) return { label: `Hace ${days}d`, stale: true };
    return { label: `Hace ${days}d`, stale: false };
  } catch {
    return { label: 'Reciente', stale: false };
  }
};

export function App() {
  const [state, setState] = useState<ProjectsState>(() => loadProjectsState());
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<TechProject | null>(null);

  // Filters
  const [kindFilter, setKindFilter] = useState<ProjectKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const updateState = (updater: (prev: ProjectsState) => ProjectsState) => {
    setState((prev) => {
      const next = updater(prev);
      saveProjectsState(next);
      return next;
    });
  };

  const handleSaveProject = (data: {
    name: string;
    code: string;
    summary: string;
    kind: ProjectKind;
    status: ProjectStatus;
    clientName: string;
    stack: string[];
    nextStep: string;
    lastProgress: string;
    repoUrl: string;
    deployUrl: string;
    localPath: string;
    infraSummary: string;
  }) => {
    const now = new Date().toISOString();
    if (editingProject) {
      updateState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === editingProject.id
            ? {
                ...p,
                ...data,
                updatedAt: now
              }
            : p
        )
      }));
      showToast(`✓ Proyecto "${data.name}" actualizado`);
    } else {
      const created: TechProject = {
        id: `prj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: data.name,
        code: data.code,
        summary: data.summary,
        kind: data.kind,
        status: data.status,
        clientName: data.clientName,
        stack: data.stack,
        lastProgress: data.lastProgress,
        nextStep: data.nextStep,
        blocker: '',
        repoUrl: data.repoUrl,
        deployUrl: data.deployUrl,
        localPath: data.localPath,
        infraSummary: data.infraSummary,
        techNotes: '',
        links: [],
        items: [],
        logs: data.lastProgress
          ? [
              {
                id: `log-init-${Date.now()}`,
                date: now,
                summary: data.lastProgress,
                nextStepSnapshot: data.nextStep || undefined
              }
            ]
          : [],
        loggedHours: 0,
        budgetCurrency: 'ARS',
        billingStatus: 'sin_cotizar',
        createdAt: now,
        updatedAt: now
      };
      updateState((prev) => ({
        ...prev,
        projects: [created, ...prev.projects]
      }));
      showToast(`🚀 Proyecto "${created.name}" creado`);
    }
    setModalOpen(false);
    setEditingProject(null);
  };

  const handleUpdateProject = (
    projectId: string,
    updater: (prev: TechProject) => TechProject
  ) => {
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? updater(p) : p))
    }));
  };

  const handleQuickChangeStatus = (projectId: string, nextStatus: ProjectStatus) => {
    handleUpdateProject(projectId, (prev) => ({
      ...prev,
      status: nextStatus,
      updatedAt: new Date().toISOString()
    }));
  };

  const handleDeleteProject = (projectId: string) => {
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId)
    }));
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
    }
    showToast('Proyecto eliminado');
  };

  const handleSendToRoutine = (
    project: TechProject,
    title: string,
    category: 'mandatory' | 'optional' = 'optional',
    itemId?: string
  ) => {
    const todayKey = sendProjectTaskToTodayRoutine(project.code || project.name, title, category);
    if (itemId) {
      handleUpdateProject(project.id, (prev) => ({
        ...prev,
        items: prev.items.map((i) =>
          i.id === itemId ? { ...i, sentToRoutineDate: todayKey } : i
        )
      }));
    }
    showToast(
      `📅 "[${project.code}] ${title.slice(0, 36)}" sumado a tu Rutina de hoy (${
        category === 'mandatory' ? 'Obligatoria' : 'Opcional'
      })`
    );
  };

  const selectedProject = useMemo(
    () => state.projects.find((p) => p.id === selectedProjectId) || null,
    [state.projects, selectedProjectId]
  );

  // Global metrics
  const metrics = useMemo(() => {
    const inFocus = state.projects.filter((p) => p.status === 'en_foco').length;
    const activeNonArchived = state.projects.filter((p) => p.status !== 'archivado').length;
    const openBugs = state.projects.reduce(
      (sum, p) => sum + p.items.filter((i) => i.kind === 'bug' && !i.done).length,
      0
    );
    const totalHours = Math.round(
      state.projects.reduce((sum, p) => sum + (p.loggedHours || 0), 0) * 10
    ) / 10;
    return { inFocus, activeNonArchived, openBugs, totalHours };
  }, [state.projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (kindFilter !== 'all' && p.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = [
          p.name,
          p.code,
          p.summary,
          p.clientName || '',
          p.nextStep,
          p.lastProgress,
          p.stack.join(' '),
          p.items.map((i) => i.title).join(' ')
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.projects, kindFilter, statusFilter, searchQuery]);

  const focusedProjects = filteredProjects.filter((p) => p.status === 'en_foco');
  const otherProjects = filteredProjects.filter((p) => p.status !== 'en_foco');
  const overWip = metrics.inFocus > state.wipLimit;

  // --- WORKSPACE VIEW (al abrir un proyecto) ---
  if (selectedProject) {
    return (
      <>
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border-2 border-cyan-400 text-cyan-200 text-xs font-black px-4 py-3 rounded-2xl shadow-2xl animate-fadeIn">
            {toast}
          </div>
        )}
        <ProjectWorkspace
          project={selectedProject}
          onBack={() => setSelectedProjectId(null)}
          onEditProjectMeta={(p) => {
            setEditingProject(p);
            setModalOpen(true);
          }}
          onUpdateProject={(updater) => handleUpdateProject(selectedProject.id, updater)}
          onDeleteProject={handleDeleteProject}
          onSendToRoutine={handleSendToRoutine}
        />
        <NewProjectModal
          isOpen={modalOpen}
          editingProject={editingProject}
          onClose={() => {
            setModalOpen(false);
            setEditingProject(null);
          }}
          onSave={handleSaveProject}
        />
      </>
    );
  }

  // --- CENTRO DE MANDO VIEW ---
  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-7 flex flex-col gap-5 animate-fadeIn">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border-2 border-cyan-400 text-cyan-200 text-xs font-black px-4 py-3 rounded-2xl shadow-2xl animate-fadeIn">
          {toast}
        </div>
      )}

      {/* Header Hero */}
      <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/45 border-2 border-slate-800 rounded-[2rem] p-5 sm:p-6 shadow-xl flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-500/20 border border-sky-500/50 text-sky-300 flex items-center justify-center shrink-0">
              <Code2 className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest text-sky-400">
                JARVIS • CENTRO DE MANDO TECH
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Proyectos Tecnológicos & Laburo
              </h1>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Retomá cualquier proyecto en 5 segundos: foco limitado, “¿en qué quedé?” y ficha técnica.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
            className="duo-btn-cyan text-slate-950 text-xs font-black px-4 py-3 rounded-2xl flex items-center justify-center gap-1.5 self-start sm:self-center active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Nuevo Proyecto</span>
          </button>
        </div>

        {/* KPI Strip + WIP Limit Control */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            className={`rounded-2xl p-3 border ${
              overWip
                ? 'bg-amber-950/40 border-amber-500/60'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-sky-400" /> En Foco (WIP)
              </span>
              <div className="flex items-center gap-1" title="Ajustar límite máximo de proyectos en foco">
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      wipLimit: Math.max(1, prev.wipLimit - 1)
                    }))
                  }
                  className="w-5 h-5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-black text-slate-300"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      wipLimit: Math.min(8, prev.wipLimit + 1)
                    }))
                  }
                  className="w-5 h-5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-black text-slate-300"
                >
                  +
                </button>
              </div>
            </div>
            <div className="text-xl font-mono font-black text-white mt-1">
              <span className={overWip ? 'text-amber-300' : 'text-sky-300'}>
                {metrics.inFocus}
              </span>
              <span className="text-sm text-slate-500"> / {state.wipLimit} máx</span>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
            <span className="text-[10px] font-black uppercase text-slate-400 block">
              Proyectos Activos
            </span>
            <span className="text-xl font-mono font-black text-white mt-1 block">
              {metrics.activeNonArchived}
            </span>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
            <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
              <Bug className="w-3.5 h-3.5 text-rose-400" /> Bugs Abiertos
            </span>
            <span
              className={`text-xl font-mono font-black mt-1 block ${
                metrics.openBugs > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {metrics.openBugs}
            </span>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
            <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400" /> Horas Registradas
            </span>
            <span className="text-xl font-mono font-black text-emerald-300 mt-1 block">
              {metrics.totalHours}h
            </span>
          </div>
        </div>

        {/* WIP Limit Alert */}
        {overWip && (
          <div className="bg-amber-950/45 border border-amber-500/60 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Tenés <strong>{metrics.inFocus} proyectos En Foco</strong> (tu límite es{' '}
                {state.wipLimit}). Pausá alguno para evitar dispersarte y terminar antes.
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Search + Filters Bar */}
      {state.projects.length > 0 && (
        <section className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Kind pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'Todos', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
                { id: 'propio', label: 'Propios', icon: <Rocket className="w-3.5 h-3.5" /> },
                { id: 'cliente', label: 'Clientes', icon: <Briefcase className="w-3.5 h-3.5" /> },
                { id: 'freelance', label: 'Freelance', icon: <Zap className="w-3.5 h-3.5" /> }
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setKindFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 transition-all ${
                  kindFilter === f.id
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {f.icon}
                <span>{f.label}</span>
              </button>
            ))}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | 'all')}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-black text-slate-200 outline-none"
            >
              <option value="all">Todos los estados</option>
              <option value="en_foco">🔥 En Foco</option>
              <option value="bloqueado">🚧 Bloqueados</option>
              <option value="pausado">⏸️ Pausados</option>
              <option value="idea">💡 Ideas / Backlog</option>
              <option value="produccion">🚀 Producción</option>
              <option value="archivado">📦 Archivados</option>
            </select>
          </div>

          {/* Search */}
          <div className="relative flex-1 md:max-w-xs">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar proyecto, cliente, stack o tarea..."
              className="w-full bg-slate-900 border border-slate-800 focus:border-sky-400 rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-white outline-none"
            />
          </div>
        </section>
      )}

      {/* Empty State */}
      {state.projects.length === 0 ? (
        <section className="bg-slate-900/70 border-2 border-dashed border-slate-800 rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-sky-500/15 border border-sky-500/40 text-sky-300 flex items-center justify-center">
            <Code2 className="w-8 h-8" />
          </div>
          <div className="max-w-md space-y-1.5">
            <h2 className="text-lg font-black text-white">
              Tu Centro de Mando está listo
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 font-medium leading-relaxed">
              Cargá tus proyectos propios (como Jarvis o Heladería) y tus laburos para clientes.
              En cada uno vas a tener siempre visible <strong>“¿En qué quedé?”</strong>, sus links técnicos y botón directo a tu Rutina.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
            className="duo-btn-cyan text-slate-950 text-xs font-black px-5 py-3 rounded-2xl flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Crear mi primer proyecto</span>
          </button>
        </section>
      ) : (
        <>
          {/* SECTION 1: EN FOCO AHORA */}
          {(statusFilter === 'all' || statusFilter === 'en_foco') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-sky-400" />
                  <span>En Foco Ahora ({focusedProjects.length})</span>
                </h2>
                <span className="text-[11px] font-bold text-slate-500">
                  Tocá una tarjeta para abrir bitácora, tareas y ficha técnica
                </span>
              </div>

              {focusedProjects.length === 0 ? (
                <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-5 text-center text-xs font-bold text-slate-500">
                  No tenés proyectos en foco con estos filtros. Mové alguno a 🔥 En Foco o creá uno nuevo.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {focusedProjects.map((project) => {
                    const prog = getProjectProgress(project);
                    const fresh = getFreshnessInfo(project.updatedAt);
                    return (
                      <div
                        key={project.id}
                        onClick={() => setSelectedProjectId(project.id)}
                        className="duo-card group cursor-pointer p-5 bg-gradient-to-b from-slate-900/95 to-sky-950/20 border-sky-500/45 hover:border-sky-400 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          {/* Card Top Row */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[11px] font-mono font-black px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40">
                                  {project.code}
                                </span>
                                <span
                                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border ${
                                    project.kind === 'propio'
                                      ? 'bg-cyan-950 text-cyan-300 border-cyan-700/60'
                                      : project.kind === 'cliente'
                                        ? 'bg-amber-950 text-amber-300 border-amber-700/60'
                                        : 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
                                  }`}
                                >
                                  {project.kind === 'propio'
                                    ? 'Propio'
                                    : project.kind === 'cliente'
                                      ? project.clientName || 'Cliente'
                                      : project.clientName || 'Freelance'}
                                </span>
                              </div>
                              <h3 className="text-lg font-black text-white mt-1.5 truncate group-hover:text-sky-300 transition-colors">
                                {project.name}
                              </h3>
                              {project.summary && (
                                <p className="text-xs text-slate-400 font-medium line-clamp-1">
                                  {project.summary}
                                </p>
                              )}
                            </div>

                            <span
                              className={`text-[10px] font-mono font-black px-2 py-1 rounded-xl border shrink-0 ${
                                fresh.stale
                                  ? 'bg-amber-950 text-amber-300 border-amber-700/60'
                                  : 'bg-slate-950 text-slate-400 border-slate-800'
                              }`}
                              title="Última actualización"
                            >
                              {fresh.stale ? `⚠️ ${fresh.label}` : fresh.label}
                            </span>
                          </div>

                          {/* CAJA DESTACADA: ¿EN QUÉ QUEDÉ? */}
                          <div className="bg-slate-950/90 border border-sky-500/35 rounded-2xl p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 flex items-center gap-1">
                                <Compass className="w-3.5 h-3.5" />
                                <span>Próximo paso</span>
                              </span>

                              {project.nextStep.trim() && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSendToRoutine(project, project.nextStep, 'optional');
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/50 text-cyan-200 text-[10px] font-black flex items-center gap-1"
                                  title="Mandar este próximo paso directo a tu Rutina de hoy"
                                >
                                  <CalendarPlus className="w-3 h-3" />
                                  <span>+ Rutina hoy</span>
                                </button>
                              )}
                            </div>

                            <p className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                              {project.nextStep.trim()
                                ? project.nextStep
                                : 'Sin próximo paso definido — abrí la ficha y dejá anotado qué sigue.'}
                            </p>

                            {project.lastProgress.trim() && (
                              <p className="text-[11px] font-medium text-slate-400 border-t border-slate-800/80 pt-1.5 line-clamp-1">
                                <span className="text-slate-500 font-bold">Último avance:</span>{' '}
                                {project.lastProgress}
                              </p>
                            )}
                          </div>

                          {/* Blocker alert if any */}
                          {project.blocker?.trim() && (
                            <div className="bg-rose-950/40 border border-rose-500/50 rounded-xl px-3 py-1.5 text-[11px] font-bold text-rose-200 flex items-center gap-1.5">
                              <AlertOctagon className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              <span className="truncate">Bloqueado: {project.blocker}</span>
                            </div>
                          )}

                          {/* Progress bar & counters */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-slate-400">
                                Tareas: {prog.done}/{prog.total} ({prog.pct}%)
                              </span>
                              <div className="flex items-center gap-2">
                                {prog.openBugs > 0 && (
                                  <span className="text-rose-400 font-mono">
                                    🐛 {prog.openBugs}
                                  </span>
                                )}
                                {project.loggedHours > 0 && (
                                  <span className="text-emerald-300 font-mono">
                                    ⏱ {project.loggedHours}h
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  prog.pct === 100 ? 'bg-emerald-500' : 'bg-sky-500'
                                }`}
                                style={{ width: `${prog.pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Card Footer: Quick links + Pause + Open */}
                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            {project.repoUrl && (
                              <a
                                href={project.repoUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-sky-300"
                                title="Abrir repositorio"
                              >
                                <GitBranch className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {project.deployUrl && (
                              <a
                                href={project.deployUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-emerald-300"
                                title="Abrir deploy / producción"
                              >
                                <Globe className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickChangeStatus(project.id, 'pausado');
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-amber-950 border border-slate-800 hover:border-amber-700 text-[10px] font-black text-slate-400 hover:text-amber-300 flex items-center gap-1"
                              title="Sacar de foco y pausar"
                            >
                              <PauseCircle className="w-3 h-3" />
                              <span>Pausar</span>
                            </button>
                          </div>

                          <span className="text-xs font-black text-sky-300 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            <span>Abrir ficha</span>
                            <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: RESTO DE PROYECTOS (Pausados, Bloqueados, Ideas, Producción, Archivados) */}
          {otherProjects.length > 0 && (
            <section className="space-y-3 pt-1">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Otros Proyectos ({otherProjects.length})
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {otherProjects.map((project) => {
                  const meta = STATUS_META[project.status];
                  const prog = getProjectProgress(project);
                  return (
                    <div
                      key={project.id}
                      onClick={() => setSelectedProjectId(project.id)}
                      className={`group cursor-pointer bg-slate-900/85 border-2 rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all ${meta.borderClass}`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-sky-300">
                            {project.code}
                          </span>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-black text-white group-hover:text-sky-300 transition-colors truncate">
                            {project.name}
                          </h3>
                          {project.clientName && (
                            <span className="text-[11px] font-bold text-amber-300 block">
                              💼 {project.clientName}
                            </span>
                          )}
                          {project.nextStep.trim() ? (
                            <p className="text-[11px] text-slate-400 font-medium mt-1 line-clamp-2">
                              <span className="text-sky-400 font-bold">Próximo:</span>{' '}
                              {project.nextStep}
                            </p>
                          ) : project.summary ? (
                            <p className="text-[11px] text-slate-500 font-medium mt-1 line-clamp-2">
                              {project.summary}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-slate-400">
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-slate-500" />
                            {prog.done}/{prog.total}
                          </span>
                          {prog.openBugs > 0 && (
                            <span className="text-rose-400">🐛 {prog.openBugs}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickChangeStatus(project.id, 'en_foco');
                          }}
                          className="px-2.5 py-1 rounded-xl bg-sky-950 hover:bg-sky-500 text-sky-300 hover:text-slate-950 border border-sky-700/60 text-[10px] font-black flex items-center gap-1 transition-colors"
                          title="Traer este proyecto a En Foco"
                        >
                          <PlayCircle className="w-3 h-3" />
                          <span>A Foco</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      <NewProjectModal
        isOpen={modalOpen}
        editingProject={editingProject}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
      />
    </div>
  );
}

export default App;
