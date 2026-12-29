import React, { useState, useEffect } from 'react';
import { ProjectKind, ProjectStatus, TechProject } from '../types';
import { Code2, Plus, X, Rocket, Briefcase, Zap } from 'lucide-react';

interface NewProjectModalProps {
  isOpen: boolean;
  editingProject?: TechProject | null;
  onClose: () => void;
  onSave: (data: {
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
  }) => void;
}

const QUICK_STACK_TAGS = [
  'React',
  'TypeScript',
  'GeneXus',
  'SQL Server',
  'Node.js',
  'Python',
  'Tailwind',
  'VPS',
  'Vercel',
  'Docker',
  'API REST',
  'PWA'
];

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  editingProject,
  onClose,
  onSave
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [summary, setSummary] = useState('');
  const [kind, setKind] = useState<ProjectKind>('propio');
  const [status, setStatus] = useState<ProjectStatus>('en_foco');
  const [clientName, setClientName] = useState('');
  const [stack, setStack] = useState<string[]>([]);
  const [stackInput, setStackInput] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [lastProgress, setLastProgress] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [deployUrl, setDeployUrl] = useState('');
  const [localPath, setLocalPath] = useState('');
  const [infraSummary, setInfraSummary] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingProject) {
      setName(editingProject.name);
      setCode(editingProject.code);
      setSummary(editingProject.summary);
      setKind(editingProject.kind);
      setStatus(editingProject.status);
      setClientName(editingProject.clientName || '');
      setStack(editingProject.stack);
      setNextStep(editingProject.nextStep);
      setLastProgress(editingProject.lastProgress);
      setRepoUrl(editingProject.repoUrl || '');
      setDeployUrl(editingProject.deployUrl || '');
      setLocalPath(editingProject.localPath || '');
      setInfraSummary(editingProject.infraSummary || '');
    } else {
      setName('');
      setCode('');
      setSummary('');
      setKind('propio');
      setStatus('en_foco');
      setClientName('');
      setStack([]);
      setStackInput('');
      setNextStep('');
      setLastProgress('');
      setRepoUrl('');
      setDeployUrl('');
      setLocalPath('');
      setInfraSummary('');
    }
  }, [isOpen, editingProject]);

  if (!isOpen) return null;

  const toggleStackTag = (tag: string) => {
    setStack((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomStack = () => {
    const clean = stackInput.trim();
    if (!clean) return;
    if (!stack.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setStack((prev) => [...prev, clean]);
    }
    setStackInput('');
  };

  const generateAutoCode = (projectName: string) => {
    const words = projectName
      .trim()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    if (words.length === 0) return 'PRJ';
    if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      code: (code.trim() || generateAutoCode(name)).toUpperCase().slice(0, 6),
      summary: summary.trim(),
      kind,
      status,
      clientName: clientName.trim(),
      stack,
      nextStep: nextStep.trim(),
      lastProgress: lastProgress.trim(),
      repoUrl: repoUrl.trim(),
      deployUrl: deployUrl.trim(),
      localPath: localPath.trim(),
      infraSummary: infraSummary.trim()
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] bg-slate-900 border-2 border-sky-500/40 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-sky-950/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-500/50 text-sky-300 flex items-center justify-center">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                {editingProject ? 'Editar Proyecto Tech' : 'Nuevo Proyecto Tecnológico'}
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Cargá lo justo para no perder nunca el contexto de este proyecto.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Tipo de proyecto */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'propio', label: 'Propio / Producto', icon: <Rocket className="w-4 h-4" /> },
                { id: 'cliente', label: 'Cliente / Laburo', icon: <Briefcase className="w-4 h-4" /> },
                { id: 'freelance', label: 'Freelance / Venta', icon: <Zap className="w-4 h-4" /> }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setKind(opt.id)}
                className={`p-2.5 rounded-2xl border-2 text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                  kind === opt.id
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {opt.icon}
                <span className="truncate">{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Nombre + Código + Estado */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="text-[11px] font-black uppercase text-slate-400 block mb-1">
                Nombre del proyecto *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Jarvis OS, API Sendbox, Heladería POS..."
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-black uppercase text-slate-400 block mb-1">
                Código
              </label>
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder={name ? generateAutoCode(name) : 'JRV'}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-sky-300 uppercase outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="text-[11px] font-black uppercase text-slate-400 block mb-1">
                Estado inicial
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
              >
                <option value="en_foco">🔥 En Foco (activo)</option>
                <option value="idea">💡 Idea / Backlog</option>
                <option value="pausado">⏸️ Pausado</option>
                <option value="bloqueado">🚧 Bloqueado</option>
                <option value="produccion">🚀 Producción / Mant.</option>
                <option value="archivado">📦 Archivado</option>
              </select>
            </div>
          </div>

          {/* Cliente (si es cliente o freelance) + Descripción */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {(kind === 'cliente' || kind === 'freelance') && (
              <div className="sm:col-span-5">
                <label className="text-[11px] font-black uppercase text-amber-300 block mb-1">
                  Cliente / Empresa
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ej: Ana (BFG) - Sendbox / Coopta"
                  className="w-full bg-slate-950 border-2 border-amber-500/35 focus:border-amber-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
                />
              </div>
            )}

            <div className={kind === 'propio' ? 'sm:col-span-12' : 'sm:col-span-7'}>
              <label className="text-[11px] font-black uppercase text-slate-400 block mb-1">
                Resumen corto (qué hace)
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Ej: Backend API en GeneXus + SQL Server en VPS para sincronizar pedidos"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-sm font-semibold text-white outline-none"
              />
            </div>
          </div>

          {/* Próximo paso concreto (clave anti-dispersión) */}
          <div className="bg-sky-950/30 border border-sky-500/35 rounded-2xl p-3.5 space-y-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-sky-300 block">
              🧭 Contexto inmediato ("¿En qué quedé?")
            </span>
            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                Próximo paso concreto (el siguiente bloque de 30-60 min)
              </label>
              <input
                type="text"
                value={nextStep}
                onChange={(e) => setNextStep(e.target.value)}
                placeholder="Ej: Probar el deploy del backend GeneXus en el VPS y verificar conexión SQL"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Último avance (opcional)
              </label>
              <input
                type="text"
                value={lastProgress}
                onChange={(e) => setLastProgress(e.target.value)}
                placeholder="Ej: Ya dejé SQL Server corriendo en el VPS y conectado en local"
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 outline-none"
              />
            </div>
          </div>

          {/* Stack chips */}
          <div>
            <label className="text-[11px] font-black uppercase text-slate-400 block mb-1.5">
              Stack tecnológico
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {QUICK_STACK_TAGS.map((tag) => {
                const active = stack.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleStackTag(tag)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition-all ${
                      active
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {active ? `✓ ${tag}` : `+ ${tag}`}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={stackInput}
                onChange={(e) => setStackInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomStack();
                  }
                }}
                placeholder="Otra tecnología (ej: C#, Next.js, ESP32...) + Enter"
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomStack}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black text-sky-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Sumar
              </button>
            </div>
          </div>

          {/* Accesos rápidos opcionales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Repo GitHub / Git (opcional)
              </label>
              <input
                type="text"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                URL Producción / Deploy (opcional)
              </label>
              <input
                type="text"
                value={deployUrl}
                onChange={(e) => setDeployUrl(e.target.value)}
                placeholder="https://mi-app.vercel.app"
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Carpeta local / KB (opcional)
              </label>
              <input
                type="text"
                value={localPath}
                onChange={(e) => setLocalPath(e.target.value)}
                placeholder="C:\Lua\Programacion\..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Entorno / VPS / BD (opcional)
              </label>
              <input
                type="text"
                value={infraSummary}
                onChange={(e) => setInfraSummary(e.target.value)}
                placeholder="Ej: VPS Linux + SQL Server + IIS"
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200 outline-none"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-black"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="duo-btn-cyan text-slate-950 text-xs font-black px-5 py-2 rounded-xl flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{editingProject ? 'Guardar cambios' : 'Crear Proyecto'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
