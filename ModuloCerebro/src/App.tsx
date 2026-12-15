import { useState, useEffect, useMemo } from 'react';
import {
  ActiveSection,
  BoardColumnId,
  BrainArea,
  BrainCard,
  BrainNote,
  BrainState,
  Order3D,
  Order3DStage,
  Printer3D,
  PrinterStatus,
  ViewMode
} from './types';
import {
  BRAIN_AREAS,
  createInitialBrainState,
  loadBrainState,
  saveBrainState,
  sendBrainCardToCalendarToday,
  syncBrainCardToLinkedCalendarTask
} from './utils/storage';
import { sound } from './utils/sound';
import { ActionBoard } from './components/ActionBoard';
import { Farm3DPanel } from './components/Farm3DPanel';
import { DumpInboxPanel } from './components/DumpInboxPanel';
import { NotesPanel } from './components/NotesPanel';
import { CardModal, NoteModal, Order3DModal, PrinterModal } from './components/BrainModals';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import {
  Brain,
  Layers,
  Cpu,
  BookMarked,
  Plus,
  Search,
  Volume2,
  VolumeX,
  Smartphone,
  LayoutGrid,
  Download,
  Upload,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import { format } from 'date-fns';

export function App() {
  const [state, setState] = useState<BrainState>(() => loadBrainState());
  const [viewMode, setViewMode] = useState<ViewMode>('mobile');
  const [activeSection, setActiveSection] = useState<ActiveSection>('board');
  const [areaFilter, setAreaFilter] = useState<BrainArea | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bridgeToast, setBridgeToast] = useState<string | null>(null);

  const showBridgeToast = (msg: string) => {
    setBridgeToast(msg);
    setTimeout(() => setBridgeToast(null), 3000);
  };

  // Modals
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<BrainCard | null>(null);
  const [defaultCardCol, setDefaultCardCol] = useState<BoardColumnId>('urgente');

  const [editingPrinter, setEditingPrinter] = useState<Printer3D | null>(null);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order3D | null>(null);

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<BrainNote | null>(null);

  useEffect(() => {
    const savedSound = localStorage.getItem('jarvis_cerebro_sound');
    if (savedSound !== null) {
      const en = savedSound === 'true';
      setSoundEnabled(en);
      sound.enabled = en;
    }

    const savedView = localStorage.getItem('jarvis_cerebro_view') as ViewMode | null;
    if (savedView === 'mobile' || savedView === 'desktop') {
      setViewMode(savedView);
    } else if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setViewMode('desktop');
    } else {
      setViewMode('mobile');
    }
  }, []);

  const updateState = (updater: (prev: BrainState) => BrainState) => {
    setState((prev) => {
      const next = updater(prev);
      saveBrainState(next);
      return next;
    });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.enabled = next;
    localStorage.setItem('jarvis_cerebro_sound', String(next));
    sound.playClick();
  };

  const toggleViewMode = () => {
    const next: ViewMode = viewMode === 'mobile' ? 'desktop' : 'mobile';
    setViewMode(next);
    localStorage.setItem('jarvis_cerebro_view', next);
    sound.playClick();
  };

  // Filtered Cards & Notes
  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.cards.filter((c) => {
      if (areaFilter !== 'all' && c.area !== areaFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.person && c.person.toLowerCase().includes(q)) ||
        c.subtasks?.some((s) => s.text.toLowerCase().includes(q))
      );
    });
  }, [state.cards, areaFilter, searchQuery]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.notes.filter((n) => {
      if (areaFilter !== 'all' && n.area !== areaFilter) return false;
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
    });
  }, [state.notes, areaFilter, searchQuery]);

  const printingPrintersCount = state.printers.filter((p) => p.status === 'printing').length;
  const urgentCount = state.cards.filter((c) => !c.completed && c.column === 'urgente').length;

  // --- HANDLERS ---
  const handleSaveCard = (
    cardData: Omit<BrainCard, 'id' | 'createdAt' | 'completed'>,
    existingId?: string
  ) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          cards: prev.cards.map((c) => (c.id === existingId ? { ...c, ...cardData } : c))
        };
      }
      return {
        ...prev,
        cards: [
          {
            ...cardData,
            id: `bc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            completed: false,
            createdAt: format(new Date(), 'yyyy-MM-dd')
          },
          ...prev.cards
        ]
      };
    });
  };

  const handleToggleCardComplete = (id: string) => {
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => {
        if (c.id !== id) return c;
        const updated = { ...c, completed: !c.completed };
        syncBrainCardToLinkedCalendarTask(updated);
        return updated;
      })
    }));
  };

  const handleMoveCardColumn = (id: string, nextCol: BoardColumnId) => {
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === id ? { ...c, column: nextCol } : c))
    }));
  };

  const handleToggleSubtask = (cardId: string, subId: string) => {
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => {
        if (c.id !== cardId || !c.subtasks) return c;
        const updated = {
          ...c,
          subtasks: c.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
        };
        syncBrainCardToLinkedCalendarTask(updated);
        return updated;
      })
    }));
  };

  const handleSendCardToToday = (card: BrainCard, category: 'optional' | 'mandatory') => {
    const res = sendBrainCardToCalendarToday(card, category);
    if (!res.taskId) return;
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === card.id
          ? { ...c, linkedTaskId: res.taskId, linkedTaskDate: res.dateStr }
          : c
      )
    }));
    showBridgeToast(
      res.alreadyExists
        ? `📅 "${card.title}" ya estaba vinculada en tu Rutina de hoy`
        : `📅 "${card.title}" enviada a tu Rutina de hoy (${
            category === 'mandatory' ? 'Obligatoria' : 'Opcional'
          })`
    );
  };

  const handleDeleteCard = (id: string) => {
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== id)
    }));
  };

  const handleCyclePrinterStatus = (printerId: string, nextStatus: PrinterStatus) => {
    updateState((prev) => ({
      ...prev,
      printers: prev.printers.map((p) => (p.id === printerId ? { ...p, status: nextStatus } : p))
    }));
  };

  const handleSavePrinter = (updated: Printer3D) => {
    updateState((prev) => ({
      ...prev,
      printers: prev.printers.map((p) => (p.id === updated.id ? updated : p))
    }));
  };

  const handleSaveOrder = (orderData: Omit<Order3D, 'id'>, existingId?: string) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          orders3d: prev.orders3d.map((o) => (o.id === existingId ? { ...o, ...orderData } : o))
        };
      }
      return {
        ...prev,
        orders3d: [{ ...orderData, id: `ord-${Date.now()}` }, ...prev.orders3d]
      };
    });
  };

  const handleDeleteOrder = (orderId: string) => {
    updateState((prev) => ({
      ...prev,
      orders3d: prev.orders3d.filter((o) => o.id !== orderId)
    }));
  };

  const handleUpdateOrderQty = (orderId: string, delta: number) => {
    updateState((prev) => ({
      ...prev,
      orders3d: prev.orders3d.map((o) => {
        if (o.id !== orderId) return o;
        const nextDone = Math.max(0, Math.min(o.quantityTotal, o.quantityDone + delta));
        return {
          ...o,
          quantityDone: nextDone,
          stage: nextDone >= o.quantityTotal ? 'listo' : o.stage
        };
      })
    }));
  };

  const handleUpdateOrderStage = (orderId: string, stage: Order3DStage) => {
    updateState((prev) => ({
      ...prev,
      orders3d: prev.orders3d.map((o) => (o.id === orderId ? { ...o, stage } : o))
    }));
  };

  const handleAssignOrderToPrinter = (order: Order3D, printerId: string) => {
    updateState((prev) => ({
      ...prev,
      printers: prev.printers.map((p) =>
        p.id === printerId
          ? {
              ...p,
              status: 'printing',
              currentJob: `${order.client}: ${order.title}`
            }
          : p
      ),
      orders3d: prev.orders3d.map((o) =>
        o.id === order.id ? { ...o, stage: 'imprimiendo', assignedPrinterId: printerId } : o
      )
    }));
  };

  const handleSaveNote = (noteData: Omit<BrainNote, 'id' | 'updatedAt'>, existingId?: string) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === existingId ? { ...n, ...noteData, updatedAt: today } : n
          )
        };
      }
      return {
        ...prev,
        notes: [
          { ...noteData, id: `note-${Date.now()}`, updatedAt: today },
          ...prev.notes
        ]
      };
    });
  };

  const handleExport = () => {
    sound.playClick();
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `jarvis_cerebro_backup_${format(new Date(), 'yyyy-MM-dd')}.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string) as BrainState;
        if (Array.isArray(parsed.cards) && Array.isArray(parsed.printers)) {
          setState(parsed);
          saveBrainState(parsed);
          sound.playCelebrate();
          alert('¡Backup de Jarvis Cerebro importado con éxito!');
        } else {
          alert('El archivo no es un backup válido de Jarvis Cerebro.');
        }
      } catch {
        alert('Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const navTabs: { id: ActiveSection; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'board',
      label: 'Tablero',
      icon: <Layers className="w-4 h-4" />,
      badge: urgentCount > 0 ? urgentCount : undefined
    },
    { id: 'dump', label: 'Dump', icon: <Brain className="w-4 h-4" /> },
    {
      id: 'farm3d',
      label: 'Granja 3D',
      icon: <Cpu className="w-4 h-4" />,
      badge: printingPrintersCount
    },
    { id: 'notes', label: 'Notas', icon: <BookMarked className="w-4 h-4" /> }
  ];

  const isMobile = viewMode === 'mobile';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 font-sans selection:bg-purple-500 selection:text-white">
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-10 right-1/4 w-80 h-80 bg-orange-600/10 rounded-full blur-3xl pointer-events-none" />

      {bridgeToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-cyan-950/95 border-2 border-cyan-400 text-cyan-100 px-4 py-2 rounded-2xl text-xs font-black shadow-2xl animate-fadeIn">
          {bridgeToast}
        </div>
      )}

      <div
        className={`w-full relative z-10 flex flex-col gap-4 animate-fadeIn ${
          isMobile
            ? 'max-w-md duo-widget-container rounded-[2.25rem] border-4 border-slate-800 p-4 shadow-2xl my-auto'
            : 'max-w-7xl mx-auto px-2 sm:px-4'
        }`}
      >
        {/* HEADER */}
        <header
          className={`flex flex-wrap items-center justify-between gap-3 ${
            isMobile
              ? ''
              : 'bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-4 shadow-xl backdrop-blur-md'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-500 flex items-center justify-center font-black text-white shadow-duo-purple text-sm">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-black text-base sm:text-lg tracking-tight text-white leading-none">
                  JARVIS CEREBRO
                </h1>
                <span className="text-[10px] font-extrabold text-purple-300 bg-purple-950/90 px-2 py-0.5 rounded-full border border-purple-800">
                  {isMobile ? 'PWA' : 'COMMAND CENTER'}
                </span>
              </div>
              {!isMobile && (
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Brain Dump, Matriz de Acción (Urgente/Planificar/Delegar/Recordatorio) y Granja 3D
                </p>
              )}
            </div>
          </div>

          {/* Desktop Section Tabs in Header */}
          {!isMobile && (
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-2xl border-2 border-slate-800">
              {navTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveSection(t.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                    activeSection === t.id
                      ? 'bg-purple-500 text-white shadow-duo-purple'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                  {t.badge !== undefined && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        activeSection === t.id ? 'bg-black/25' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Utilities */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExport}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800 border-2 border-slate-700 hover:border-cyan-400 flex items-center justify-center text-cyan-400"
              title="Exportar Backup JSON"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <label
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800 border-2 border-slate-700 hover:border-indigo-400 flex items-center justify-center text-indigo-400 cursor-pointer"
              title="Importar Backup JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>

            <button
              type="button"
              onClick={toggleSound}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center"
              title={soundEnabled ? 'Silenciar' : 'Activar sonido'}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleViewMode}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800 border-2 border-slate-700 hidden sm:flex items-center justify-center text-teal-400 hover:border-teal-400"
              title={isMobile ? 'Cambiar a Command Center PC' : 'Cambiar a Vista Celular'}
            >
              {isMobile ? <LayoutGrid className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setEditingCard(null);
                setDefaultCardCol('urgente');
                setCardModalOpen(true);
              }}
              className="duo-btn-purple text-white font-black px-2.5 sm:px-3.5 py-2 rounded-xl text-xs flex items-center gap-1 active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">Nueva</span>
            </button>
          </div>
        </header>

        {/* SEARCH + AREA FILTER BAR (on Board and Notes) */}
        {(activeSection === 'board' || activeSection === 'notes') && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar por texto, cliente, persona o subtarea..."
                className="w-full bg-slate-900/90 border-2 border-slate-800 focus:border-purple-400 rounded-2xl pl-9 pr-3 py-2 text-xs font-bold text-slate-100 placeholder:text-slate-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setAreaFilter('all');
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-black border shrink-0 ${
                  areaFilter === 'all'
                    ? 'bg-purple-500 text-white border-purple-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                Todas
              </button>
              {Object.values(BRAIN_AREAS).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setAreaFilter(a.id);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-black border shrink-0 ${
                    areaFilter === a.id
                      ? a.activeBtnClass
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {a.tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MAIN CONTENT */}
        <main className="space-y-5 min-h-[320px]">
          {activeSection === 'board' && (
            <>
              {/* On Desktop, show compact Brain Dump strip above or below board */}
              <ActionBoard
                cards={filteredCards}
                isMobile={isMobile}
                onAddCard={(col) => {
                  setEditingCard(null);
                  setDefaultCardCol(col);
                  setCardModalOpen(true);
                }}
                onEditCard={(c) => {
                  setEditingCard(c);
                  setCardModalOpen(true);
                }}
                onDeleteCard={handleDeleteCard}
                onToggleComplete={handleToggleCardComplete}
                onMoveColumn={handleMoveCardColumn}
                onToggleSubtask={handleToggleSubtask}
                onSendToToday={handleSendCardToToday}
              />
            </>
          )}

          {activeSection === 'dump' && (
            <DumpInboxPanel
              scratchpad={state.scratchpad}
              onChangeScratchpad={(val) =>
                updateState((prev) => ({ ...prev, scratchpad: val }))
              }
              onProcessCards={(newCards, remainingText) =>
                updateState((prev) => ({
                  ...prev,
                  scratchpad: remainingText,
                  cards: [...newCards, ...prev.cards]
                }))
              }
              onSaveAsNote={(title, content) =>
                handleSaveNote({ title, content, area: 'personal', pinned: false })
              }
            />
          )}

          {activeSection === 'farm3d' && (
            <Farm3DPanel
              printers={state.printers}
              orders={state.orders3d}
              filamentStock={state.filamentStock || []}
              onEditPrinter={(p) => setEditingPrinter(p)}
              onCyclePrinterStatus={handleCyclePrinterStatus}
              onAddOrder={() => {
                setEditingOrder(null);
                setOrderModalOpen(true);
              }}
              onEditOrder={(o) => {
                setEditingOrder(o);
                setOrderModalOpen(true);
              }}
              onDeleteOrder={handleDeleteOrder}
              onUpdateOrderQty={handleUpdateOrderQty}
              onUpdateOrderStage={handleUpdateOrderStage}
              onAssignOrderToPrinter={handleAssignOrderToPrinter}
              onUpdateFilamentStock={(nextStock) =>
                updateState((prev) => ({ ...prev, filamentStock: nextStock }))
              }
            />
          )}

          {activeSection === 'notes' && (
            <NotesPanel
              notes={filteredNotes}
              onAddNote={() => {
                setEditingNote(null);
                setNoteModalOpen(true);
              }}
              onEditNote={(n) => {
                setEditingNote(n);
                setNoteModalOpen(true);
              }}
              onDeleteNote={(id) =>
                updateState((prev) => ({
                  ...prev,
                  notes: prev.notes.filter((n) => n.id !== id)
                }))
              }
              onTogglePin={(id) =>
                updateState((prev) => ({
                  ...prev,
                  notes: prev.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n))
                }))
              }
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar */}
        {isMobile && (
          <nav className="sticky bottom-1 bg-slate-950/95 backdrop-blur-md border-2 border-slate-800 rounded-2xl p-1.5 grid grid-cols-4 gap-1 shadow-xl">
            {navTabs.map((t) => {
              const active = activeSection === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveSection(t.id);
                  }}
                  className={`relative py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-black transition-all ${
                    active
                      ? 'bg-purple-500 text-white shadow-duo-purple'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                  {t.badge !== undefined && !active && (
                    <span className="absolute top-1 right-2 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Footer */}
        <footer className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-bold flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
            <span>Jarvis Brain & 3D Farm Engine • Local-first + PWA</span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (confirm('¿Restablecer los datos de ejemplo de Jarvis Cerebro?')) {
                const seed = createInitialBrainState();
                setState(seed);
                saveBrainState(seed);
              }
            }}
            className="text-slate-500 hover:text-rose-400 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset ejemplo</span>
          </button>
        </footer>
      </div>

      <PwaInstallBanner />

      <CardModal
        isOpen={cardModalOpen}
        onClose={() => {
          setCardModalOpen(false);
          setEditingCard(null);
        }}
        onSave={handleSaveCard}
        initialCard={editingCard}
        defaultColumn={defaultCardCol}
      />

      <PrinterModal
        printer={editingPrinter}
        onClose={() => setEditingPrinter(null)}
        onSave={handleSavePrinter}
      />

      <Order3DModal
        isOpen={orderModalOpen}
        onClose={() => {
          setOrderModalOpen(false);
          setEditingOrder(null);
        }}
        onSave={handleSaveOrder}
        initialOrder={editingOrder}
      />

      <NoteModal
        isOpen={noteModalOpen}
        onClose={() => {
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        initialNote={editingNote}
      />
    </div>
  );
}

export default App;
