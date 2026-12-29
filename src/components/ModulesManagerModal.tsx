import React from 'react';
import {
  ConfigurableModuleId,
  MODULE_CATALOG,
  ModuleDefinition
} from '../utils/moduleRegistry';
import {
  Blocks,
  Check,
  Lock,
  Plus,
  Sparkles,
  X,
  Zap,
  CalendarCheck,
  Brain,
  Wallet,
  Cpu,
  Utensils,
  GraduationCap,
  Code2
} from 'lucide-react';

interface ModulesManagerModalProps {
  isOpen: boolean;
  enabledModules: ConfigurableModuleId[];
  onToggleModule: (id: ConfigurableModuleId) => void;
  onClose: () => void;
}

const getModuleIcon = (id: ConfigurableModuleId) => {
  switch (id) {
    case 'dump':
      return <Zap className="w-5 h-5" />;
    case 'calendario':
      return <CalendarCheck className="w-5 h-5" />;
    case 'cerebro':
      return <Brain className="w-5 h-5" />;
    case 'finanzas':
      return <Wallet className="w-5 h-5" />;
    case 'farm3d':
      return <Cpu className="w-5 h-5" />;
    case 'salud':
      return <Utensils className="w-5 h-5" />;
    case 'facu':
      return <GraduationCap className="w-5 h-5" />;
    case 'proyectos':
      return <Code2 className="w-5 h-5" />;
  }
};

export const ModulesManagerModal: React.FC<ModulesManagerModalProps> = ({
  isOpen,
  enabledModules,
  onToggleModule,
  onClose
}) => {
  if (!isOpen) return null;

  const coreModules = MODULE_CATALOG.filter((m) => m.tier === 'core');
  const addonModules = MODULE_CATALOG.filter((m) => m.tier === 'addon');

  const renderCard = (mod: ModuleDefinition) => {
    const isCore = mod.tier === 'core';
    const isEnabled = isCore || enabledModules.includes(mod.id);

    return (
      <div
        key={mod.id}
        className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 transition-all ${
          isEnabled
            ? 'bg-slate-900/95 border-slate-700'
            : 'bg-slate-950/70 border-slate-800/80 opacity-85 hover:opacity-100'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${mod.accentClass}`}
            >
              {getModuleIcon(mod.id)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="font-black text-sm text-white truncate">{mod.name}</h4>
                <span
                  className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${
                    isCore
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-700/60'
                      : 'bg-amber-950 text-amber-300 border-amber-700/60'
                  }`}
                >
                  {isCore ? 'Base' : 'Opcional'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5 leading-snug">
                {mod.tagline}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          {mod.features.map((f) => (
            <span
              key={f}
              className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
            >
              • {f}
            </span>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
          {isCore ? (
            <span className="text-[11px] font-black text-cyan-400 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" /> Incluido en la base
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onToggleModule(mod.id)}
              className={`w-full py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                isEnabled
                  ? 'bg-emerald-500/20 hover:bg-rose-500/20 text-emerald-300 hover:text-rose-300 border border-emerald-500/50 hover:border-rose-500/50'
                  : 'duo-btn-cyan text-slate-950'
              }`}
            >
              {isEnabled ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Activo (clic para quitar)</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Agregar módulo</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-slate-900 border-2 border-cyan-500/40 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-cyan-950/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 flex items-center justify-center">
              <Blocks className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                Personalizar Módulos de Jarvis OS
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Dump, Rutina y Cerebro vienen incluidos de base. Activá solo los módulos extra que uses.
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

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-6">
          {/* Core section */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-black uppercase tracking-wider text-cyan-300">
                Módulos Base (Siempre activos — {coreModules.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {coreModules.map(renderCard)}
            </div>
          </section>

          {/* Optional Add-ons section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  Módulos Opcionales / Agregables ({enabledModules.length - coreModules.length}/
                  {addonModules.length} activos)
                </h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500">
                Quitar un módulo solo lo oculta — tus datos nunca se borran.
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {addonModules.map(renderCard)}
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="duo-btn-cyan text-slate-950 font-black text-xs px-5 py-2.5 rounded-xl"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
