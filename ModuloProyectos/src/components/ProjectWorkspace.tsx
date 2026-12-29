import React, { useState } from 'react';
import {
  BillingStatus,
  ProjectItem,
  ProjectItemKind,
  ProjectPriority,
  ProjectStatus,
  ProjectWorkspaceTab,
  TechProject
} from '../types';
import { getProjectProgress } from '../storage';
import {
  ArrowLeft,
  Compass,
  CheckSquare,
  Wrench,
  Briefcase,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Bug,
  Lightbulb,
  Target,
  Server,
  Clock,
  AlertOctagon,
  Pencil,
  GitBranch,
  Globe,
  FolderOpen,
  History
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface ProjectWorkspaceProps {
  project: TechProject;
  onBack: () => void;
  onEditProjectMeta: (project: TechProject) => void;
  onUpdateProject: (updater: (prev: TechProject) => TechProject) => void;
  onDeleteProject: (id: string) => void;
  onSendToRoutine: (
    project: TechProject,
    title: string,
    category: 'mandatory' | 'optional',
    itemId?: string
  ) => void;
}

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'en_foco', label: '🔥 En Foco' },
  { value: 'idea', label: '💡 Idea / Backlog' },
  { value: 'pausado', label: '⏸️ Pausado' },
  { value: 'bloqueado', label: '🚧 Bloqueado' },
  { value: 'produccion', label: '🚀 Producción' },
  { value: 'archivado', label: '📦 Archivado' }
];

const ITEM_KIND_META: Record<
  ProjectItemKind,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  hito: {
    label: 'Hito / Feature',
    badgeClass: 'bg-sky-950 text-sky-300 border-sky-700/60',
    icon: <Target className="w-3.5 h-3.5" />
  },
  bug: {
    label: 'Bug',
    badgeClass: 'bg-rose-950 text-rose-300 border-rose-700/60',
    icon: <Bug className="w-3.5 h-3.5" />
  },
  idea: {
    label: 'Idea',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-700/60',
    icon: <Lightbulb className="w-3.5 h-3.5" />
  },
  infra: {
    label: 'Técnico / Infra',
    badgeClass: 'bg-purple-950 text-purple-300 border-purple-700/60',
    icon: <Server className="w-3.5 h-3.5" />
  }
};

const PRIORITY_BADGE: Record<ProjectPriority, string> = {
  alta: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
  media: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  baja: 'bg-slate-800 text-slate-400 border-slate-700'
};

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({
  project,
  onBack,
  onEditProjectMeta,
  onUpdateProject,
  onDeleteProject,
  onSendToRoutine
}) => {
  const [tab, setTab] = useState<ProjectWorkspaceTab>('contexto');

  // Contexto & Bitácora states
  const [checkpointText, setCheckpointText] = useState('');
  const [checkpointHours, setCheckpointHours] = useState('');
  const [copiedPath, setCopiedPath] = useState(false);

  // Tareas / Bugs / Ideas states
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemKind, setNewItemKind] = useState<ProjectItemKind>('hito');
  const [newItemPriority, setNewItemPriority] = useState<ProjectPriority>('media');
  const [itemFilter, setItemFilter] = useState<ProjectItemKind | 'all' | 'open'>('all');

  // Ficha técnica states
  const [newStackTag, setNewStackTag] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  // Horas rápidas
  const [manualHours, setManualHours] = useState('');
  const [manualHoursNote, setManualHoursNote] = useState('');

  const progress = getProjectProgress(project);
  const nowIso = () => new Date().toISOString();

  const touchUpdate = (updater: (prev: TechProject) => TechProject) => {
    onUpdateProject((prev) => ({
      ...updater(prev),
      updatedAt: nowIso()
    }));
  };

  // --- CONTEXTO HANDLERS ---
  const handleCompleteNextStep = () => {
    const doneStep = project.nextStep.trim();
    if (!doneStep) return;
    touchUpdate((prev) => ({
      ...prev,
      lastProgress: `Completado: ${doneStep}`,
      nextStep: '',
      logs: [
        {
          id: `log-${Date.now()}`,
          date: nowIso(),
          summary: `✓ Completé próximo paso: ${doneStep}`
        },
        ...prev.logs
      ]
    }));
  };

  const handleAddCheckpoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkpointText.trim()) return;
    const hrs = parseFloat(checkpointHours.replace(',', '.'));
    const validHours = !isNaN(hrs) && hrs > 0 ? hrs : undefined;

    touchUpdate((prev) => ({
      ...prev,
      lastProgress: checkpointText.trim(),
      loggedHours: validHours
        ? Math.round((prev.loggedHours + validHours) * 100) / 100
        : prev.loggedHours,
      logs: [
        {
          id: `log-${Date.now()}`,
          date: nowIso(),
          summary: checkpointText.trim(),
          nextStepSnapshot: prev.nextStep.trim() || undefined,
          hours: validHours
        },
        ...prev.logs
      ]
    }));
    setCheckpointText('');
    setCheckpointHours('');
  };

  const handleDeleteLog = (logId: string) => {
    touchUpdate((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.id !== logId)
    }));
  };

  // --- TAREAS / BUGS / IDEAS HANDLERS ---
  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;
    const item: ProjectItem = {
      id: `itm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: newItemTitle.trim(),
      kind: newItemKind,
      priority: newItemPriority,
      done: false,
      createdAt: nowIso()
    };
    touchUpdate((prev) => ({
      ...prev,
      items: [item, ...prev.items]
    }));
    setNewItemTitle('');
  };

  const handleToggleItem = (itemId: string) => {
    touchUpdate((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.id === itemId
          ? { ...i, done: !i.done, doneAt: !i.done ? nowIso() : undefined }
          : i
      )
    }));
  };

  const handleDeleteItem = (itemId: string) => {
    touchUpdate((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId)
    }));
  };

  const handlePromoteItemToNextStep = (item: ProjectItem) => {
    touchUpdate((prev) => ({
      ...prev,
      nextStep: item.title
    }));
  };

  // --- FICHA TÉCNICA HANDLERS ---
  const handleCopyLocalPath = async () => {
    if (!project.localPath) return;
    try {
      await navigator.clipboard.writeText(project.localPath);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const handleAddStackTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newStackTag.trim();
    if (!clean) return;
    if (!project.stack.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      touchUpdate((prev) => ({ ...prev, stack: [...prev.stack, clean] }));
    }
    setNewStackTag('');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) return;
    const url = /^https?:\/\//i.test(newLinkUrl.trim())
      ? newLinkUrl.trim()
      : `https://${newLinkUrl.trim()}`;
    touchUpdate((prev) => ({
      ...prev,
      links: [
        ...prev.links,
        { id: `lnk-${Date.now()}`, label: newLinkLabel.trim(), url }
      ]
    }));
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  // --- HORAS HANDLER ---
  const handleQuickAddHours = (delta: number, note?: string) => {
    if (delta <= 0) return;
    touchUpdate((prev) => ({
      ...prev,
      loggedHours: Math.round((prev.loggedHours + delta) * 100) / 100,
      logs: [
        {
          id: `log-h-${Date.now()}`,
          date: nowIso(),
          summary: note?.trim() || `Sesión de trabajo registrada (+${delta}h)`,
          hours: delta
        },
        ...prev.logs
      ]
    }));
  };

  const filteredItems = project.items
    .filter((i) => {
      if (itemFilter === 'open') return !i.done;
      if (itemFilter !== 'all') return i.kind === itemFilter;
      return true;
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const pOrder = { alta: 0, media: 1, baja: 2 };
      return pOrder[a.priority] - pOrder[b.priority];
    });

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col gap-5 animate-fadeIn">
      {/* Top Back + Project Header */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/40 border-2 border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 active:scale-95 transition-all"
              title="Volver al Centro de Mando"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-black px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40">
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
                    ? '🚀 Propio'
                    : project.kind === 'cliente'
                      ? '💼 Cliente'
                      : '⚡ Freelance'}
                </span>
                {project.clientName && (
                  <span className="text-xs font-bold text-amber-200">
                    • {project.clientName}
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-white mt-1 truncate">
                {project.name}
              </h1>
              {project.summary && (
                <p className="text-xs sm:text-sm text-slate-400 font-medium mt-0.5">
                  {project.summary}
                </p>
              )}
            </div>
          </div>

          {/* Status Selector + Edit + Delete */}
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={project.status}
              onChange={(e) =>
                touchUpdate((prev) => ({
                  ...prev,
                  status: e.target.value as ProjectStatus
                }))
              }
              className="bg-slate-950 border-2 border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-black text-white outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onEditProjectMeta(project)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-sky-300"
              title="Editar nombre, código o datos base"
            >
              <Pencil className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (
                  confirm(
                    `¿Eliminar el proyecto "${project.name}" y toda su bitácora y tareas?`
                  )
                ) {
                  onDeleteProject(project.id);
                }
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400"
              title="Eliminar proyecto"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick stats + stack strip */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-2 flex-wrap">
            {project.stack.length > 0 ? (
              project.stack.map((tech) => (
                <span
                  key={tech}
                  className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
                >
                  {tech}
                </span>
              ))
            ) : (
              <span className="text-[11px] font-semibold text-slate-500">
                Sin stack cargado (agregalo en Ficha Técnica)
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-sky-300 font-mono">
              Avance: {progress.done}/{progress.total} ({progress.pct}%)
            </span>
            {progress.openBugs > 0 && (
              <span className="text-rose-400 font-mono">
                🐛 {progress.openBugs} {progress.openBugs === 1 ? 'bug' : 'bugs'}
              </span>
            )}
            {project.loggedHours > 0 && (
              <span className="text-emerald-300 font-mono">
                ⏱ {project.loggedHours}h
              </span>
            )}
          </div>
        </div>

        {/* Quick external links bar if available */}
        {(project.repoUrl || project.deployUrl || project.localPath) && (
          <div className="flex items-center gap-2 flex-wrap">
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
              >
                <GitBranch className="w-3.5 h-3.5 text-sky-400" />
                <span>Repo</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            )}
            {project.deployUrl && (
              <a
                href={project.deployUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-emerald-300 flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Deploy / Prod</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            )}
            {project.localPath && (
              <button
                type="button"
                onClick={handleCopyLocalPath}
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5"
                title="Copiar ruta local al portapapeles"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                <span className="max-w-[220px] truncate">{project.localPath}</span>
                {copiedPath ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3 text-slate-500" />
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Workspace Tabs */}
      <div className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 overflow-x-auto">
        {(
          [
            {
              id: 'contexto',
              label: '¿En qué quedé? & Bitácora',
              icon: <Compass className="w-4 h-4" />
            },
            {
              id: 'tareas',
              label: `Tareas, Bugs & Ideas (${project.items.filter((i) => !i.done).length})`,
              icon: <CheckSquare className="w-4 h-4" />
            },
            {
              id: 'ficha',
              label: 'Ficha Técnica & Accesos',
              icon: <Wrench className="w-4 h-4" />
            },
            {
              id: 'cliente',
              label:
                project.kind === 'propio'
                  ? `Horas (${project.loggedHours}h)`
                  : `Cliente & Horas (${project.loggedHours}h)`,
              icon: <Briefcase className="w-4 h-4" />
            }
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shrink-0 ${
              tab === t.id
                ? 'bg-sky-500 text-slate-950 shadow-duo-cyan'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: CONTEXTO & BITÁCORA ("¿EN QUÉ QUEDÉ?") */}
      {tab === 'contexto' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Columna Izquierda: Próximo paso + Bloqueador */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Próximo Paso Concreto */}
            <div className="bg-gradient-to-br from-sky-950/50 to-slate-900 border-2 border-sky-500/45 rounded-3xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Compass className="w-4 h-4" />
                  <span>Próximo Paso Concreto</span>
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {project.nextStep.trim() && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onSendToRoutine(project, project.nextStep, 'optional')
                        }
                        className="px-2.5 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 text-[11px] font-black flex items-center gap-1"
                        title="Agregar como tarea opcional a tu Rutina de hoy"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>+ Rutina hoy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSendToRoutine(project, project.nextStep, 'mandatory')
                        }
                        className="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 text-[11px] font-black flex items-center gap-1"
                        title="Agregar como tarea OBLIGATORIA a tu Rutina de hoy"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>+ Obligatoria</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCompleteNextStep}
                        className="px-2.5 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black flex items-center gap-1"
                        title="Marcar hecho y archivarlo en la bitácora"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Ya lo hice</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <textarea
                rows={2}
                value={project.nextStep}
                onChange={(e) =>
                  touchUpdate((prev) => ({ ...prev, nextStep: e.target.value }))
                }
                placeholder="Escribí EXACTAMENTE lo próximo que tenés que hacer cuando vuelvas a abrir este proyecto (ej: 'Arreglar CORS en el endpoint /login de GeneXus y probar desde React')."
                className="w-full bg-slate-950/90 border-2 border-slate-800 focus:border-sky-400 rounded-2xl p-3 text-sm font-bold text-white placeholder:text-slate-600 outline-none leading-relaxed"
              />

              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3">
                <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Último avance registrado
                </label>
                <input
                  type="text"
                  value={project.lastProgress}
                  onChange={(e) =>
                    touchUpdate((prev) => ({ ...prev, lastProgress: e.target.value }))
                  }
                  placeholder="Ej: Dejé la pantalla de reportes terminada y probada en local"
                  className="w-full bg-transparent text-xs font-semibold text-slate-200 placeholder:text-slate-600 outline-none"
                />
              </div>
            </div>

            {/* Bloqueador actual */}
            <div
              className={`rounded-3xl p-4 border-2 space-y-2 ${
                project.blocker?.trim()
                  ? 'bg-rose-950/30 border-rose-500/50'
                  : 'bg-slate-900/80 border-slate-800'
              }`}
            >
              <span className="text-xs font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4" />
                <span>Bloqueador / Dependencia externa (si hay)</span>
              </span>
              <input
                type="text"
                value={project.blocker || ''}
                onChange={(e) =>
                  touchUpdate((prev) => ({ ...prev, blocker: e.target.value }))
                }
                placeholder="Ej: Esperando que Ana confirme los campos del cliente Sendbox / esperando acceso al VPS..."
                className="w-full bg-slate-950/80 border border-slate-800 focus:border-rose-400 rounded-xl px-3 py-2 text-xs font-semibold text-slate-100 placeholder:text-slate-600 outline-none"
              />
            </div>

            {/* Formulario rápido de Checkpoint de cierre de sesión */}
            <form
              onSubmit={handleAddCheckpoint}
              className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <History className="w-4 h-4" />
                  <span>Guardar Checkpoint de hoy (Bitácora)</span>
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  Ideal antes de cerrar la compu
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={checkpointText}
                  onChange={(e) => setCheckpointText(e.target.value)}
                  placeholder="¿Qué avanzaste, qué rompiste o qué aprendiste hoy en este proyecto?"
                  className="flex-1 bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none"
                />
                <input
                  type="text"
                  value={checkpointHours}
                  onChange={(e) => setCheckpointHours(e.target.value)}
                  placeholder="Hs (opc)"
                  className="w-full sm:w-20 bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-emerald-300 outline-none"
                  title="Horas dedicadas en esta sesión (opcional)"
                />
                <button
                  type="submit"
                  disabled={!checkpointText.trim()}
                  className="duo-btn-emerald disabled:opacity-40 text-slate-950 text-xs font-black px-4 py-2 rounded-xl shrink-0"
                >
                  Registrar
                </button>
              </div>
            </form>
          </div>

          {/* Columna Derecha: Línea de tiempo de Checkpoints */}
          <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">
                Bitácora de Avances ({project.logs.length})
              </h3>
            </div>

            {project.logs.length === 0 ? (
              <div className="text-center py-8 px-4 bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-xs font-bold text-slate-400">
                  Todavía no hay checkpoints en este proyecto.
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Cada vez que termines de codear, dejá una línea rápida acá y la próxima vez retomás en 5 segundos.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {project.logs.map((log) => (
                  <div
                    key={log.id}
                    className="group bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-black text-sky-400">
                        {(() => {
                          try {
                            return format(parseISO(log.date), "dd/MM/yyyy • HH:mm", {
                              locale: es
                            });
                          } catch {
                            return log.date;
                          }
                        })()}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {log.hours && (
                          <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-800">
                            +{log.hours}h
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition-opacity"
                          title="Eliminar entrada"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-slate-200 leading-snug">
                      {log.summary}
                    </p>
                    {log.nextStepSnapshot && (
                      <p className="text-[10px] font-medium text-slate-500">
                        Próximo paso en ese momento: {log.nextStepSnapshot}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TAREAS, BUGS & IDEAS */}
      {tab === 'tareas' && (
        <div className="space-y-4">
          {/* Form nueva tarea/bug/idea */}
          <form
            onSubmit={handleAddItem}
            className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col sm:flex-row gap-2.5"
          >
            <select
              value={newItemKind}
              onChange={(e) => setNewItemKind(e.target.value as ProjectItemKind)}
              className="bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-black text-white outline-none"
            >
              <option value="hito">🎯 Hito / Feature</option>
              <option value="bug">🐛 Bug</option>
              <option value="infra">🔧 Técnico / Infra</option>
              <option value="idea">💡 Idea futura</option>
            </select>

            <input
              type="text"
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              placeholder="Ej: Conectar API de login / Bug al recargar en móvil / Agregar export PDF..."
              className="flex-1 bg-slate-950 border-2 border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-white outline-none"
            />

            <select
              value={newItemPriority}
              onChange={(e) => setNewItemPriority(e.target.value as ProjectPriority)}
              className="bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-black text-white outline-none"
            >
              <option value="alta">🔴 Alta</option>
              <option value="media">🟡 Media</option>
              <option value="baja">⚪ Baja</option>
            </select>

            <button
              type="submit"
              disabled={!newItemTitle.trim()}
              className="duo-btn-cyan disabled:opacity-40 text-slate-950 text-xs font-black px-4 py-2 rounded-xl flex items-center justify-center gap-1 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Agregar</span>
            </button>
          </form>

          {/* Filtros */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: `Todo (${project.items.length})` },
                {
                  id: 'open',
                  label: `Pendientes (${project.items.filter((i) => !i.done).length})`
                },
                {
                  id: 'hito',
                  label: `🎯 Hitos (${project.items.filter((i) => i.kind === 'hito').length})`
                },
                {
                  id: 'bug',
                  label: `🐛 Bugs (${project.items.filter((i) => i.kind === 'bug' && !i.done).length})`
                },
                {
                  id: 'infra',
                  label: `🔧 Infra (${project.items.filter((i) => i.kind === 'infra').length})`
                },
                {
                  id: 'idea',
                  label: `💡 Ideas (${project.items.filter((i) => i.kind === 'idea').length})`
                }
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setItemFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition-all ${
                  itemFilter === f.id
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Lista de items */}
          {filteredItems.length === 0 ? (
            <div className="text-center py-10 bg-slate-900/60 border border-dashed border-slate-800 rounded-3xl">
              <p className="text-sm font-bold text-slate-400">
                No hay ítems en esta vista.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Cargá acá features, bugs que encontraste o ideas sueltas para sacarlas de la cabeza.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredItems.map((item) => {
                const meta = ITEM_KIND_META[item.kind];
                return (
                  <div
                    key={item.id}
                    className={`bg-slate-900/90 border rounded-2xl p-3 flex items-center justify-between gap-3 flex-wrap transition-all ${
                      item.done
                        ? 'border-slate-800/60 opacity-60'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleToggleItem(item.id)}
                        className="shrink-0 text-sky-400 hover:scale-110 transition-transform"
                      >
                        {item.done ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-600 hover:text-sky-400" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs sm:text-sm font-bold ${
                            item.done ? 'line-through text-slate-500' : 'text-white'
                          }`}
                        >
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-md border flex items-center gap-1 ${meta.badgeClass}`}
                          >
                            {meta.icon}
                            <span>{meta.label}</span>
                          </span>
                          <span
                            className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md border ${PRIORITY_BADGE[item.priority]}`}
                          >
                            {item.priority}
                          </span>
                          {item.sentToRoutineDate && (
                            <span className="text-[10px] font-mono font-bold text-cyan-400">
                              📅 Enviada a Rutina ({item.sentToRoutineDate})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!item.done && (
                        <>
                          <button
                            type="button"
                            onClick={() => handlePromoteItemToNextStep(item)}
                            className="px-2.5 py-1 rounded-xl bg-sky-950 hover:bg-sky-900 border border-sky-700/60 text-sky-300 text-[11px] font-black"
                            title="Fijar como 'Próximo paso concreto' del proyecto"
                          >
                            🧭 Fijar próximo
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSendToRoutine(project, item.title, 'optional', item.id)
                            }
                            className="px-2.5 py-1 rounded-xl bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-[11px] font-black flex items-center gap-1"
                            title="Mandar a tu Rutina de hoy"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span>Hoy</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                        title="Borrar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FICHA TÉCNICA & ACCESOS */}
      {tab === 'ficha' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Accesos principales + Stack */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-sky-300">
                Accesos, Entorno e Infraestructura
              </h3>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Repositorio GitHub / Git
                </label>
                <input
                  type="text"
                  value={project.repoUrl || ''}
                  onChange={(e) =>
                    touchUpdate((prev) => ({ ...prev, repoUrl: e.target.value }))
                  }
                  placeholder="https://github.com/..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  URL Producción / Deploy / Staging
                </label>
                <input
                  type="text"
                  value={project.deployUrl || ''}
                  onChange={(e) =>
                    touchUpdate((prev) => ({ ...prev, deployUrl: e.target.value }))
                  }
                  placeholder="https://..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Ruta local / Carpeta / Knowledge Base
                </label>
                <input
                  type="text"
                  value={project.localPath || ''}
                  onChange={(e) =>
                    touchUpdate((prev) => ({ ...prev, localPath: e.target.value }))
                  }
                  placeholder="C:\Lua\Programacion\..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Infra / Servidor / Base de Datos
                </label>
                <input
                  type="text"
                  value={project.infraSummary || ''}
                  onChange={(e) =>
                    touchUpdate((prev) => ({ ...prev, infraSummary: e.target.value }))
                  }
                  placeholder="Ej: VPS Windows + SQL Server 2022 + IIS + API GeneXus"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none"
                />
              </div>
            </div>

            {/* Stack editable */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">
                Stack Tecnológico
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="text-xs font-bold px-2.5 py-1 rounded-xl bg-sky-950 border border-sky-700/60 text-sky-200 flex items-center gap-1.5"
                  >
                    <span>{tech}</span>
                    <button
                      type="button"
                      onClick={() =>
                        touchUpdate((prev) => ({
                          ...prev,
                          stack: prev.stack.filter((s) => s !== tech)
                        }))
                      }
                      className="text-sky-400 hover:text-rose-400 font-black"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddStackTag} className="flex gap-2">
                <input
                  type="text"
                  value={newStackTag}
                  onChange={(e) => setNewStackTag(e.target.value)}
                  placeholder="Agregar tecnología..."
                  className="flex-1 bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black text-sky-300"
                >
                  + Sumar
                </button>
              </form>
            </div>
          </div>

          {/* Enlaces rápidos + Notas técnicas */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-cyan-300">
                Enlaces Rápidos (Panel VPS, Swagger, Figma, Docs...)
              </h3>

              {project.links.length > 0 && (
                <div className="space-y-1.5">
                  {project.links.map((lnk) => (
                    <div
                      key={lnk.id}
                      className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2"
                    >
                      <a
                        href={lnk.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-cyan-300 hover:underline flex items-center gap-1.5 truncate"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{lnk.label}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          touchUpdate((prev) => ({
                            ...prev,
                            links: prev.links.filter((l) => l.id !== lnk.id)
                          }))
                        }
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddLink} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={newLinkLabel}
                  onChange={(e) => setNewLinkLabel(e.target.value)}
                  placeholder="Etiqueta (ej: Panel Vercel)"
                  className="sm:col-span-5 bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
                />
                <input
                  type="text"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="sm:col-span-5 bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs font-mono text-white outline-none"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs rounded-xl py-1.5"
                >
                  + Link
                </button>
              </form>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-purple-300">
                Notas Técnicas / Comandos / Arquitectura
              </h3>
              <textarea
                rows={8}
                value={project.techNotes}
                onChange={(e) =>
                  touchUpdate((prev) => ({ ...prev, techNotes: e.target.value }))
                }
                placeholder="Anotá comandos de build/deploy, puertos, nombres de tablas, decisiones de arquitectura o cosas que siempre te olvidás..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-purple-400 rounded-2xl p-3 text-xs font-mono text-slate-200 placeholder:text-slate-600 outline-none leading-relaxed"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CLIENTE, PRESUPUESTO & HORAS */}
      {tab === 'cliente' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Datos comerciales / cliente */}
          <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4" />
              <span>Cliente, Alcance y Presupuesto</span>
            </h3>

            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Cliente / Empresa / Referente
              </label>
              <input
                type="text"
                value={project.clientName || ''}
                onChange={(e) =>
                  touchUpdate((prev) => ({ ...prev, clientName: e.target.value }))
                }
                placeholder="Ej: Ana (BFG) → Sendbox / Coopta / Propio"
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Presupuesto / Monto
                </label>
                <input
                  type="number"
                  min={0}
                  value={project.budgetAmount ?? ''}
                  onChange={(e) =>
                    touchUpdate((prev) => ({
                      ...prev,
                      budgetAmount: e.target.value ? Number(e.target.value) : undefined
                    }))
                  }
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 rounded-xl px-3 py-2 text-sm font-mono font-bold text-emerald-300 outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Moneda
                </label>
                <select
                  value={project.budgetCurrency}
                  onChange={(e) =>
                    touchUpdate((prev) => ({
                      ...prev,
                      budgetCurrency: e.target.value === 'USD' ? 'USD' : 'ARS'
                    }))
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-black text-white outline-none"
                >
                  <option value="ARS">ARS ($)</option>
                  <option value="USD">USD (US$)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Estado cobro
                </label>
                <select
                  value={project.billingStatus || 'sin_cotizar'}
                  onChange={(e) =>
                    touchUpdate((prev) => ({
                      ...prev,
                      billingStatus: e.target.value as BillingStatus
                    }))
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-black text-white outline-none"
                >
                  <option value="sin_cotizar">Sin cotizar</option>
                  <option value="presupuestado">Presupuestado</option>
                  <option value="en_curso">En curso</option>
                  <option value="cobrado_parcial">Cobrado parcial</option>
                  <option value="cobrado">Cobrado total ✓</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Horas estimadas totales (opcional)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={project.estimatedHours ?? ''}
                onChange={(e) =>
                  touchUpdate((prev) => ({
                    ...prev,
                    estimatedHours: e.target.value ? Number(e.target.value) : undefined
                  }))
                }
                placeholder="Ej: 20"
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white outline-none"
              />
            </div>
          </div>

          {/* Control de horas trabajadas */}
          <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>Horas Invertidas</span>
              </h3>
              <span className="text-2xl font-mono font-black text-white">
                {project.loggedHours}h
                {project.estimatedHours ? (
                  <span className="text-xs text-slate-400 font-bold">
                    {' '}
                    / {project.estimatedHours}h
                  </span>
                ) : null}
              </span>
            </div>

            {project.estimatedHours && project.estimatedHours > 0 && (
              <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    project.loggedHours > project.estimatedHours
                      ? 'bg-rose-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((project.loggedHours / project.estimatedHours) * 100)
                    )}%`
                  }}
                />
              </div>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400">Sumar rápido:</span>
              {[0.5, 1, 2, 4].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => handleQuickAddHours(h)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 text-xs font-mono font-black active:scale-95"
                >
                  +{h}h
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = parseFloat(manualHours.replace(',', '.'));
                if (isNaN(val) || val <= 0) return;
                handleQuickAddHours(val, manualHoursNote);
                setManualHours('');
                setManualHoursNote('');
              }}
              className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800"
            >
              <input
                type="text"
                value={manualHours}
                onChange={(e) => setManualHours(e.target.value)}
                placeholder="Ej: 1.5"
                className="w-full sm:w-24 bg-slate-950 border border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
              />
              <input
                type="text"
                value={manualHoursNote}
                onChange={(e) => setManualHoursNote(e.target.value)}
                placeholder="Detalle opcional (ej: soporte Coopta)"
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none"
              />
              <button
                type="submit"
                className="duo-btn-emerald text-slate-950 text-xs font-black px-4 py-2 rounded-xl shrink-0"
              >
                + Cargar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
