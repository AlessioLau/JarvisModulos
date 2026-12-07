import React, { useState, useEffect, lazy, Suspense } from 'react';
import { HubModule, LobbyHome } from './components/LobbyHome';
import { HubPwaBanner } from './components/HubPwaBanner';
import {
  exportMasterJarvisBackup,
  HubTelemetry,
  importMasterJarvisBackup,
  readHubTelemetry
} from './utils/unifiedStorage';
import { Home, CalendarCheck, Wallet, Brain, Download } from 'lucide-react';

const CalendarioApp = lazy(() => import('../ModuloCalendario/src/App'));
const FinanzasApp = lazy(() => import('../ModuloFinanzas/src/App'));
const CerebroApp = lazy(() => import('../ModuloCerebro/src/App'));

export function App() {
  const [activeModule, setActiveModule] = useState<HubModule>(() => {
    const saved = localStorage.getItem('jarvis_hub_active_module') as HubModule | null;
    if (saved && ['lobby', 'calendario', 'finanzas', 'cerebro'].includes(saved)) {
      return saved;
    }
    return 'lobby';
  });

  const [telemetry, setTelemetry] = useState<HubTelemetry>(() => readHubTelemetry());
  const [reloadNonce, setReloadNonce] = useState(0);

  // Refresh live telemetry every time we return to Lobby
  useEffect(() => {
    if (activeModule === 'lobby') {
      setTelemetry(readHubTelemetry());
    }
    localStorage.setItem('jarvis_hub_active_module', activeModule);
  }, [activeModule, reloadNonce]);

  const handleImportMaster = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const ok = importMasterJarvisBackup(String(ev.target?.result || ''));
      if (ok) {
        setReloadNonce((n) => n + 1);
        setTelemetry(readHubTelemetry());
        alert('¡Backup Total de Jarvis OS restaurado con éxito! Todos tus módulos están actualizados.');
      } else {
        alert('El archivo no corresponde a un Backup Total válido de Jarvis OS.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const navButtons: {
    id: HubModule;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    activeClass: string;
  }[] = [
    {
      id: 'lobby',
      label: 'Lobby',
      shortLabel: 'Lobby',
      icon: <Home className="w-4 h-4" />,
      activeClass: 'bg-slate-100 text-slate-950'
    },
    {
      id: 'calendario',
      label: 'Rutina & Diario',
      shortLabel: 'Rutina',
      icon: <CalendarCheck className="w-4 h-4" />,
      activeClass: 'bg-cyan-500 text-slate-950 shadow-duo-cyan'
    },
    {
      id: 'finanzas',
      label: 'Finanzas',
      shortLabel: 'Finanzas',
      icon: <Wallet className="w-4 h-4" />,
      activeClass: 'bg-emerald-500 text-slate-950 shadow-duo-emerald'
    },
    {
      id: 'cerebro',
      label: 'Cerebro & 3D',
      shortLabel: 'Cerebro',
      icon: <Brain className="w-4 h-4" />,
      activeClass: 'bg-purple-500 text-white shadow-duo-purple'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Unified Persistent Top Dock */}
      <nav className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90 px-2 sm:px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Mini Brand */}
          <button
            type="button"
            onClick={() => setActiveModule('lobby')}
            className="flex items-center gap-2 shrink-0 group"
            title="Volver al Lobby de Jarvis OS"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 via-emerald-400 to-purple-500 p-[2px]">
              <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center font-black text-xs text-cyan-300 group-hover:scale-105 transition-transform">
                J
              </div>
            </div>
            <span className="hidden md:inline font-black text-sm tracking-tight text-white">
              JARVIS <span className="text-cyan-400">OS</span>
            </span>
          </button>

          {/* Module Switcher Pills */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800">
            {navButtons.map((btn) => {
              const active = activeModule === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setActiveModule(btn.id)}
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 ${
                    active ? btn.activeClass : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  {btn.icon}
                  <span className="hidden sm:inline">{btn.label}</span>
                  <span className="sm:hidden">{btn.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Master Backup icon on right */}
          <button
            type="button"
            onClick={exportMasterJarvisBackup}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 text-[11px] font-extrabold text-slate-300 hover:text-cyan-300 transition-colors shrink-0"
            title="Descargar Backup Total JSON de todos los módulos"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">Backup Total</span>
          </button>
        </div>
      </nav>

      {/* Active Module Viewport */}
      <div className="flex-1" key={`${activeModule}-${reloadNonce}`}>
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <div className="flex items-center gap-2.5 text-sm font-black text-cyan-400 animate-pulse">
                <div className="w-4 h-4 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
                <span>Cargando módulo Jarvis...</span>
              </div>
            </div>
          }
        >
          {activeModule === 'lobby' && (
            <LobbyHome
              telemetry={telemetry}
              onSelectModule={setActiveModule}
              onExportMaster={exportMasterJarvisBackup}
              onImportMaster={handleImportMaster}
            />
          )}
          {activeModule === 'calendario' && <CalendarioApp />}
          {activeModule === 'finanzas' && <FinanzasApp />}
          {activeModule === 'cerebro' && <CerebroApp />}
        </Suspense>
      </div>

      {/* Unified Jarvis OS PWA Install Banner */}
      <HubPwaBanner />
    </div>
  );
}

export default App;
