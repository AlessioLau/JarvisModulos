import React, { useState, useEffect, lazy, Suspense } from 'react';
import { HubModule, LobbyHome } from './components/LobbyHome';
import { HubPwaBanner } from './components/HubPwaBanner';
import { DumpStreamView } from './components/DumpStreamView';
import { ContextBacklinksDrawer, ContextFocus } from './components/ContextBacklinksDrawer';
import { QuickExpenseFromDumpModal, TopicModal } from './components/KnowledgeModals';
import { FocusTimerWidget } from './components/FocusTimerWidget';
import { ModulesManagerModal } from './components/ModulesManagerModal';
import {
  exportMasterJarvisBackup,
  HubTelemetry,
  importMasterJarvisBackup,
  readHubTelemetry,
  resetAllJarvisData
} from './utils/unifiedStorage';
import {
  ConfigurableModuleId,
  CORE_MODULE_IDS,
  loadEnabledModules,
  saveEnabledModules
} from './utils/moduleRegistry';
import {
  DailyMood,
  FocusSession,
  HubExtrasState,
  loadHubExtras,
  saveHubExtras
} from './utils/hubExtrasStorage';
import {
  linkBlockToNewBrainCard,
  linkBlockToNewCalendarTask,
  linkBlockToNewNote,
  linkBlockToNewTransaction,
  loadKnowledgeState,
  saveKnowledgeState,
  syncAutoTopicLinksForBlock
} from './knowledge/engine';
import { DumpBlock, JarvisTopic, KnowledgeState } from './knowledge/types';
import {
  Home,
  Zap,
  CalendarCheck,
  Wallet,
  Brain,
  Cpu,
  Utensils,
  Link2,
  Download,
  Timer,
  GraduationCap,
  Blocks,
  Code2
} from 'lucide-react';
import { format } from 'date-fns';

const CalendarioApp = lazy(() => import('../ModuloCalendario/src/App'));
const FinanzasApp = lazy(() => import('../ModuloFinanzas/src/App'));
const CerebroApp = lazy(() => import('../ModuloCerebro/src/App'));
const Farm3DApp = lazy(() => import('../Modulo3D/src/App'));
const SaludApp = lazy(() => import('../ModuloSalud/src/App'));
const FacuApp = lazy(() => import('../ModuloFacu/src/App'));
const ProyectosApp = lazy(() => import('../ModuloProyectos/src/App'));

export function App() {
  const [activeModule, setActiveModule] = useState<HubModule>(() => {
    const saved = localStorage.getItem('jarvis_hub_active_module') as HubModule | null;
    if (
      saved &&
      [
        'lobby',
        'dump',
        'calendario',
        'finanzas',
        'cerebro',
        'farm3d',
        'salud',
        'facu',
        'proyectos'
      ].includes(saved)
    ) {
      return saved;
    }
    return 'lobby';
  });

  const [telemetry, setTelemetry] = useState<HubTelemetry>(() => readHubTelemetry());
  const [knowledge, setKnowledge] = useState<KnowledgeState>(() => loadKnowledgeState());
  const [extras, setExtras] = useState<HubExtrasState>(() => loadHubExtras());
  const [enabledModules, setEnabledModules] = useState<ConfigurableModuleId[]>(() =>
    loadEnabledModules()
  );
  const [reloadNonce, setReloadNonce] = useState(0);

  // Global Tools Modals / Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFocus, setDrawerFocus] = useState<ContextFocus | null>(null);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<JarvisTopic | null>(null);
  const [expenseBlock, setExpenseBlock] = useState<DumpBlock | null>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [modulesModalOpen, setModulesModalOpen] = useState(false);

  // Ensure activeModule is valid & enabled
  useEffect(() => {
    if (
      activeModule !== 'lobby' &&
      !enabledModules.includes(activeModule as ConfigurableModuleId)
    ) {
      setActiveModule('lobby');
    }
  }, [activeModule, enabledModules]);

  const handleToggleEnabledModule = (id: ConfigurableModuleId) => {
    if (CORE_MODULE_IDS.includes(id)) return;
    setEnabledModules((prev) => {
      const next = prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id];
      saveEnabledModules(next);
      return next;
    });
  };

  const todayKey = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    if (activeModule === 'lobby') {
      setTelemetry(readHubTelemetry());
    }
    localStorage.setItem('jarvis_hub_active_module', activeModule);
  }, [activeModule, reloadNonce, knowledge, extras]);

  const updateKnowledge = (updater: (prev: KnowledgeState) => KnowledgeState) => {
    setKnowledge((prev) => {
      const next = updater(prev);
      saveKnowledgeState(next);
      return next;
    });
  };

  const updateExtras = (updater: (prev: HubExtrasState) => HubExtrasState) => {
    setExtras((prev) => {
      const next = updater(prev);
      saveHubExtras(next);
      return next;
    });
  };

  // --- KNOWLEDGE GRAPH HANDLERS ---

  const handleAddSingleBlock = (text: string, nestUnderLast: boolean) => {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');

    updateKnowledge((prev) => {
      const todayBlocks = prev.blocks
        .filter((b) => b.date === todayStr)
        .sort((a, b) => a.order - b.order);
      const lastBlock = todayBlocks[todayBlocks.length - 1];
      const parentId =
        nestUnderLast && lastBlock ? lastBlock.parentId || lastBlock.id : undefined;

      const newBlock: DumpBlock = {
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        date: todayStr,
        createdAt: now.toISOString(),
        parentId,
        text,
        order: todayBlocks.length + 1
      };

      const nextLinks = syncAutoTopicLinksForBlock(newBlock, prev.topics, prev.links);
      return {
        ...prev,
        blocks: [...prev.blocks, newBlock],
        links: nextLinks
      };
    });
  };

  const handleAddBulkBlocks = (rawMultiline: string) => {
    const lines = rawMultiline.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) return;

    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');

    updateKnowledge((prev) => {
      const todayBlocks = prev.blocks.filter((b) => b.date === todayStr);
      let order = todayBlocks.length;
      let lastTopLevelId: string | undefined;

      const newBlocks: DumpBlock[] = [];
      let nextLinks = prev.links;

      lines.forEach((rawLine, idx) => {
        const isIndented = rawLine.startsWith('  ') || rawLine.startsWith('\t');
        order++;
        const blk: DumpBlock = {
          id: `blk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          date: todayStr,
          createdAt: new Date(now.getTime() + idx * 1000).toISOString(),
          parentId: isIndented && lastTopLevelId ? lastTopLevelId : undefined,
          text: rawLine.trim(),
          order
        };
        if (!isIndented) {
          lastTopLevelId = blk.id;
        }
        newBlocks.push(blk);
        nextLinks = syncAutoTopicLinksForBlock(blk, prev.topics, nextLinks);
      });

      return {
        ...prev,
        blocks: [...prev.blocks, ...newBlocks],
        links: nextLinks
      };
    });
  };

  const handleReplaceTodayBlocks = (rawMultiline: string) => {
    const lines = rawMultiline.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');

    updateKnowledge((prev) => {
      const otherDayBlocks = prev.blocks.filter((b) => b.date !== todayStr);
      const prevTodayBlocks = prev.blocks
        .filter((b) => b.date === todayStr)
        .sort((a, b) => a.order - b.order);

      // Pool of previous today's blocks by trimmed text so existing links/IDs survive edits
      const reusePool = [...prevTodayBlocks];
      let lastTopLevelId: string | undefined;
      const nextTodayBlocks: DumpBlock[] = [];
      const keptBlockIds = new Set<string>();

      lines.forEach((rawLine, idx) => {
        const isIndented = rawLine.startsWith('  ') || rawLine.startsWith('\t');
        const trimmed = rawLine.trim();
        const matchIdx = reusePool.findIndex((b) => b.text.trim() === trimmed);
        const existing = matchIdx >= 0 ? reusePool.splice(matchIdx, 1)[0] : undefined;

        const id = existing?.id || `blk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
        const blk: DumpBlock = {
          id,
          date: todayStr,
          createdAt: existing?.createdAt || new Date(now.getTime() + idx * 1000).toISOString(),
          parentId: isIndented && lastTopLevelId ? lastTopLevelId : undefined,
          text: trimmed,
          order: idx + 1
        };

        if (!isIndented) {
          lastTopLevelId = blk.id;
        }
        keptBlockIds.add(blk.id);
        nextTodayBlocks.push(blk);
      });

      // Remove links pointing to deleted today blocks, then sync auto-topic links for all kept today blocks
      const removedTodayIds = new Set(
        prevTodayBlocks.filter((b) => !keptBlockIds.has(b.id)).map((b) => b.id)
      );
      let nextLinks = prev.links.filter(
        (l) =>
          !(
            (l.fromType === 'dump' && removedTodayIds.has(l.fromId)) ||
            (l.toType === 'dump' && removedTodayIds.has(l.toId))
          )
      );

      for (const blk of nextTodayBlocks) {
        nextLinks = syncAutoTopicLinksForBlock(blk, prev.topics, nextLinks);
      }

      return {
        ...prev,
        blocks: [...otherDayBlocks, ...nextTodayBlocks],
        links: nextLinks
      };
    });
  };

  const handleUpdateBlockText = (blockId: string, nextText: string) => {
    updateKnowledge((prev) => {
      const updatedBlock = prev.blocks.find((b) => b.id === blockId);
      if (!updatedBlock) return prev;
      const nextBlock = { ...updatedBlock, text: nextText };
      const nextLinks = syncAutoTopicLinksForBlock(nextBlock, prev.topics, prev.links);
      return {
        ...prev,
        blocks: prev.blocks.map((b) => (b.id === blockId ? nextBlock : b)),
        links: nextLinks
      };
    });
  };

  const handleDeleteBlock = (blockId: string) => {
    updateKnowledge((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== blockId),
      links: prev.links.filter(
        (l) =>
          !(
            (l.fromType === 'dump' && l.fromId === blockId) ||
            (l.toType === 'dump' && l.toId === blockId)
          )
      )
    }));
  };

  const handleManualLinkTopic = (blockId: string, topicId: string) => {
    updateKnowledge((prev) => {
      const exists = prev.links.some(
        (l) =>
          l.fromType === 'dump' &&
          l.fromId === blockId &&
          l.toType === 'topic' &&
          l.toId === topicId
      );
      if (exists) return prev;
      return {
        ...prev,
        links: [
          ...prev.links,
          {
            id: `lnk-man-${Date.now()}`,
            fromType: 'dump',
            fromId: blockId,
            toType: 'topic',
            toId: topicId,
            origin: 'manual',
            createdAt: new Date().toISOString()
          }
        ]
      };
    });
  };

  const handleSaveTopic = (topicData: Omit<JarvisTopic, 'id'>, existingId?: string) => {
    updateKnowledge((prev) => {
      const nextTopics = existingId
        ? prev.topics.map((t) => (t.id === existingId ? { ...t, ...topicData } : t))
        : [...prev.topics, { ...topicData, id: `top-${Date.now()}` }];

      // Re-run auto-linking across all existing DumpBlocks so past blocks immediately link to the new/edited topic!
      let nextLinks = prev.links;
      for (const blk of prev.blocks) {
        nextLinks = syncAutoTopicLinksForBlock(blk, nextTopics, nextLinks);
      }

      return {
        ...prev,
        topics: nextTopics,
        links: nextLinks
      };
    });
  };

  const handleConvertToTask = (blk: DumpBlock) => {
    const link = linkBlockToNewCalendarTask(blk, 'optional');
    updateKnowledge((prev) => ({ ...prev, links: [...prev.links, link] }));
    setReloadNonce((n) => n + 1);
  };

  const handleConfirmExpenseFromDump = (payload: Parameters<typeof linkBlockToNewTransaction>[1]) => {
    if (!expenseBlock) return;
    const link = linkBlockToNewTransaction(expenseBlock, payload);
    updateKnowledge((prev) => ({ ...prev, links: [...prev.links, link] }));
    setReloadNonce((n) => n + 1);
  };

  const handleConvertToCard = (blk: DumpBlock) => {
    const link = linkBlockToNewBrainCard(blk, 'planificar');
    updateKnowledge((prev) => ({ ...prev, links: [...prev.links, link] }));
    setReloadNonce((n) => n + 1);
  };

  const handleConvertToNote = (blk: DumpBlock) => {
    const link = linkBlockToNewNote(blk);
    updateKnowledge((prev) => ({ ...prev, links: [...prev.links, link] }));
    setReloadNonce((n) => n + 1);
  };

  const openContextDrawer = (focus: ContextFocus | null) => {
    setDrawerFocus(focus);
    setDrawerOpen(true);
  };

  const handleImportMaster = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const ok = importMasterJarvisBackup(String(ev.target?.result || ''));
      if (ok) {
        setKnowledge(loadKnowledgeState());
        setExtras(loadHubExtras());
        setEnabledModules(loadEnabledModules());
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

  const handleResetAllData = () => {
    const ok1 = confirm(
      '¿Querés vaciar TODOS los datos locales de Jarvis OS (Rutina, Finanzas, Cerebro, 3D, Salud, Facu, Proyectos, Dump y Foco) para empezar completamente de cero?'
    );
    if (!ok1) return;
    const ok2 = confirm(
      'Última confirmación: si querés conservar tus datos actuales, descargá primero un "Backup Total". ¿Confirmás empezar en blanco?'
    );
    if (!ok2) return;
    resetAllJarvisData();
    setKnowledge(loadKnowledgeState());
    setExtras(loadHubExtras());
    setEnabledModules(loadEnabledModules());
    setActiveModule('lobby');
    setReloadNonce((n) => n + 1);
    setTelemetry(readHubTelemetry());
    alert('✓ Jarvis OS quedó completamente limpio con los módulos base (Dump, Rutina y Cerebro).');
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
      id: 'dump',
      label: 'Dump',
      shortLabel: 'Dump',
      icon: <Zap className="w-4 h-4" />,
      activeClass: 'bg-indigo-500 text-white shadow-duo-purple'
    },
    {
      id: 'calendario',
      label: 'Rutina',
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
      label: 'Cerebro',
      shortLabel: 'Cerebro',
      icon: <Brain className="w-4 h-4" />,
      activeClass: 'bg-purple-500 text-white shadow-duo-purple'
    },
    {
      id: 'farm3d',
      label: '3D',
      shortLabel: '3D',
      icon: <Cpu className="w-4 h-4" />,
      activeClass: 'bg-orange-500 text-slate-950 shadow-duo-orange'
    },
    {
      id: 'salud',
      label: 'Salud',
      shortLabel: 'Salud',
      icon: <Utensils className="w-4 h-4" />,
      activeClass: 'bg-teal-500 text-slate-950 shadow-duo-emerald'
    },
    {
      id: 'facu',
      label: 'Facu',
      shortLabel: 'Facu',
      icon: <GraduationCap className="w-4 h-4" />,
      activeClass: 'bg-violet-500 text-white shadow-duo-purple'
    },
    {
      id: 'proyectos',
      label: 'Proyectos',
      shortLabel: 'Tech',
      icon: <Code2 className="w-4 h-4" />,
      activeClass: 'bg-sky-500 text-slate-950 shadow-duo-cyan'
    }
  ];

  const visibleNavButtons = navButtons.filter(
    (b) => b.id === 'lobby' || enabledModules.includes(b.id as ConfigurableModuleId)
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Unified Persistent Top Dock */}
      <nav className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90 px-2 sm:px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Brand */}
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
            <span className="hidden lg:inline font-black text-sm tracking-tight text-white">
              JARVIS <span className="text-cyan-400">OS</span>
            </span>
          </button>

          {/* Module Switcher Pills */}
          <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800 overflow-x-auto">
            {visibleNavButtons.map((btn) => {
              const active = activeModule === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setActiveModule(btn.id)}
                  className={`px-2 sm:px-3 py-1.5 rounded-xl text-[10px] sm:text-xs font-black flex items-center gap-1 transition-all active:scale-95 shrink-0 ${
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

          {/* Right Global Tools: Modules Manager, Focus Timer, Connections Explorer + Master Backup */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setModulesModalOpen(true)}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-[11px] font-black text-amber-300 transition-colors"
              title="Agregar o quitar módulos opcionales de Jarvis OS"
            >
              <Blocks className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Módulos</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusOpen((v) => !v)}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl border text-[11px] font-black transition-colors ${
                focusOpen
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-800 hover:border-cyan-500/50 text-cyan-300'
              }`}
              title="Abrir Timer de Foco + Ruido de Lavadora"
            >
              <Timer className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Foco</span>
            </button>

            <button
              type="button"
              onClick={() => openContextDrawer(null)}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-700/60 text-[11px] font-black text-indigo-300 transition-colors"
              title="Explorar conexiones y menciones en el Dump de cualquier tarea, gasto o tema"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Conexiones</span>
            </button>

            <button
              type="button"
              onClick={exportMasterJarvisBackup}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 text-[11px] font-extrabold text-slate-300 hover:text-cyan-300 transition-colors"
              title="Descargar Backup Total JSON de todos los módulos"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden xl:inline">Backup Total</span>
            </button>
          </div>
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
              enabledModules={enabledModules}
              manifesto={extras.manifesto}
              todayMood={extras.moodByDate[todayKey]}
              onUpdateManifesto={(nextManifesto) =>
                updateExtras((prev) => ({ ...prev, manifesto: nextManifesto }))
              }
              onSelectMood={(mood: DailyMood) =>
                updateExtras((prev) => ({
                  ...prev,
                  moodByDate: { ...prev.moodByDate, [todayKey]: mood }
                }))
              }
              onSelectModule={setActiveModule}
              onQuickDump={(txt) => handleAddSingleBlock(txt, false)}
              onOpenExplorer={() => openContextDrawer(null)}
              onOpenFocusTimer={() => setFocusOpen(true)}
              onOpenModulesManager={() => setModulesModalOpen(true)}
              onExportMaster={exportMasterJarvisBackup}
              onImportMaster={handleImportMaster}
              onResetAllData={handleResetAllData}
            />
          )}
          {activeModule === 'dump' && (
            <DumpStreamView
              state={knowledge}
              onAddSingleBlock={handleAddSingleBlock}
              onAddBulkBlocks={handleAddBulkBlocks}
              onReplaceTodayBlocks={handleReplaceTodayBlocks}
              onUpdateBlockText={handleUpdateBlockText}
              onDeleteBlock={handleDeleteBlock}
              onConvertToTask={handleConvertToTask}
              onOpenConvertExpense={(blk) => setExpenseBlock(blk)}
              onConvertToCard={handleConvertToCard}
              onConvertToNote={handleConvertToNote}
              onOpenContext={(focus) => openContextDrawer(focus)}
              onOpenNewTopic={() => {
                setEditingTopic(null);
                setTopicModalOpen(true);
              }}
              onEditTopic={(t) => {
                setEditingTopic(t);
                setTopicModalOpen(true);
              }}
            />
          )}
          {activeModule === 'calendario' && <CalendarioApp />}
          {activeModule === 'finanzas' && <FinanzasApp />}
          {activeModule === 'cerebro' && <CerebroApp />}
          {activeModule === 'farm3d' && <Farm3DApp />}
          {activeModule === 'salud' && <SaludApp />}
          {activeModule === 'facu' && <FacuApp />}
          {activeModule === 'proyectos' && <ProyectosApp />}
        </Suspense>
      </div>

      {/* Persistent Floating Focus Timer + White Noise ("Lavadora") */}
      <FocusTimerWidget
        isOpen={focusOpen}
        onClose={() => setFocusOpen(false)}
        onOpen={() => setFocusOpen(true)}
        sessions={extras.focusSessions}
        onLogSession={(session: FocusSession) =>
          updateExtras((prev) => ({
            ...prev,
            focusSessions: [session, ...prev.focusSessions]
          }))
        }
        onDeleteSession={(sessionId: string) =>
          updateExtras((prev) => ({
            ...prev,
            focusSessions: prev.focusSessions.filter((s) => s.id !== sessionId)
          }))
        }
        onCalendarCredited={() => setReloadNonce((n) => n + 1)}
      />

      {/* Global Bidirectional Context & Backlinks Drawer */}
      <ContextBacklinksDrawer
        isOpen={drawerOpen}
        focus={drawerFocus}
        state={knowledge}
        onClose={() => setDrawerOpen(false)}
        onSelectFocus={(next) => setDrawerFocus(next)}
        onNavigateModule={setActiveModule}
        onManualLinkTopic={handleManualLinkTopic}
      />

      {/* Topic & Quick Expense Conversion Modals */}
      <TopicModal
        isOpen={topicModalOpen}
        onClose={() => {
          setTopicModalOpen(false);
          setEditingTopic(null);
        }}
        onSave={handleSaveTopic}
        initialTopic={editingTopic}
      />

      <QuickExpenseFromDumpModal
        block={expenseBlock}
        onClose={() => setExpenseBlock(null)}
        onConfirm={handleConfirmExpenseFromDump}
      />

      <ModulesManagerModal
        isOpen={modulesModalOpen}
        enabledModules={enabledModules}
        onToggleModule={handleToggleEnabledModule}
        onClose={() => setModulesModalOpen(false)}
      />

      <HubPwaBanner />
    </div>
  );
}

export default App;
