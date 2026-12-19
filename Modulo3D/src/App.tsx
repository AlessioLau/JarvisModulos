import { useState } from 'react';
import {
  Farm3DState,
  Farm3DTab,
  Order3D,
  Order3DStage,
  Printer3D,
  PrinterStatus
} from './types';
import { loadFarm3DState, ORDER_3D_STAGES, saveFarm3DState } from './storage';
import { Calculator3D } from './components/Calculator3D';
import { FilamentStockPanel } from './components/FilamentStockPanel';
import { Order3DModal, PrinterModal } from './components/Farm3DModals';
import {
  Cpu,
  Calculator,
  Disc3,
  Plus,
  Minus,
  Pencil,
  Trash2,
  Play,
  PauseCircle,
  Wrench,
  Package,
  Send,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function App() {
  const [state, setState] = useState<Farm3DState>(() => loadFarm3DState());
  const [activeTab, setActiveTab] = useState<Farm3DTab>('machines');

  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState<Printer3D | null>(null);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order3D | null>(null);

  const updateState = (updater: (prev: Farm3DState) => Farm3DState) => {
    setState((prev) => {
      const next = updater(prev);
      saveFarm3DState(next);
      return next;
    });
  };

  const printingCount = state.printers.filter((p) => p.status === 'printing').length;
  const idlePrinters = state.printers.filter((p) => p.status === 'idle');
  const lowStockCount = state.filamentStock.filter(
    (f) => f.gramsRemaining <= f.lowThreshold
  ).length;

  const handleSavePrinter = (data: Omit<Printer3D, 'id'>, existingId?: string) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          printers: prev.printers.map((p) => (p.id === existingId ? { ...p, ...data } : p))
        };
      }
      return {
        ...prev,
        printers: [...prev.printers, { ...data, id: `p-${Date.now()}` }]
      };
    });
  };

  const handleDeletePrinter = (printerId: string) => {
    updateState((prev) => ({
      ...prev,
      printers: prev.printers.filter((p) => p.id !== printerId)
    }));
  };

  const handleCyclePrinterStatus = (printerId: string, nextStatus: PrinterStatus) => {
    updateState((prev) => ({
      ...prev,
      printers: prev.printers.map((p) => (p.id === printerId ? { ...p, status: nextStatus } : p))
    }));
  };

  const handleSaveOrder = (data: Omit<Order3D, 'id'>, existingId?: string) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          orders3d: prev.orders3d.map((o) => (o.id === existingId ? { ...o, ...data } : o))
        };
      }
      return {
        ...prev,
        orders3d: [{ ...data, id: `ord-${Date.now()}` }, ...prev.orders3d]
      };
    });
  };

  const handleUpdateOrderQty = (orderId: string, delta: number) => {
    updateState((prev) => ({
      ...prev,
      orders3d: prev.orders3d.map((o) => {
        if (o.id !== orderId) return o;
        const nextDone = Math.max(0, Math.min(o.quantityTotal, o.quantityDone + delta));
        if (nextDone >= o.quantityTotal && o.quantityDone < o.quantityTotal) {
          confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
        }
        return {
          ...o,
          quantityDone: nextDone,
          stage: nextDone >= o.quantityTotal ? 'listo' : o.stage
        };
      })
    }));
  };

  const handleUpdateOrderStage = (orderId: string, stage: Order3DStage) => {
    if (stage === 'listo') {
      confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
    }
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
          ? { ...p, status: 'printing', currentJob: `${order.client}: ${order.title}` }
          : p
      ),
      orders3d: prev.orders3d.map((o) =>
        o.id === order.id ? { ...o, stage: 'imprimiendo', assignedPrinterId: printerId } : o
      )
    }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 font-sans selection:bg-orange-500 selection:text-white">
      <div className="fixed top-1/4 left-1/3 w-96 h-96 bg-orange-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-7xl mx-auto relative z-10 flex flex-col gap-5 animate-fadeIn">
        {/* Header */}
        <header className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-500 flex items-center justify-center font-black text-slate-950 shadow-duo-orange">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-black text-base sm:text-lg tracking-tight text-white leading-none">
                JARVIS GRANJA 3D
              </h1>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                {printingCount}/{state.printers.length} impresoras produciendo •{' '}
                {state.orders3d.filter((o) => o.stage !== 'listo').length} pedidos activos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-2xl border-2 border-slate-800 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('machines')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'machines'
                  ? 'bg-orange-500 text-slate-950 shadow-duo-orange'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Máquinas & Pedidos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('calculator')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'calculator'
                  ? 'bg-orange-500 text-slate-950 shadow-duo-orange'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Calculadora</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('stock')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'stock'
                  ? 'bg-orange-500 text-slate-950 shadow-duo-orange'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              <span>Stock Filamentos</span>
              {lowStockCount > 0 && (
                <span
                  className={`text-[10px] font-mono px-1.5 rounded-full ${
                    activeTab === 'stock'
                      ? 'bg-black/25 text-slate-950'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  }`}
                >
                  {lowStockCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {activeTab === 'calculator' && <Calculator3D />}

        {activeTab === 'stock' && (
          <FilamentStockPanel
            stock={state.filamentStock}
            onUpdateStock={(nextStock) =>
              updateState((prev) => ({ ...prev, filamentStock: nextStock }))
            }
          />
        )}

        {activeTab === 'machines' && (
          <div className="flex flex-col gap-6">
            {/* 1. Printers */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-orange-400" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-white">
                    Mis Impresoras 3D ({state.printers.length})
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingPrinter(null);
                    setPrinterModalOpen(true);
                  }}
                  className="duo-btn-orange text-white text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1 active:scale-95"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Nueva Impresora</span>
                </button>
              </div>

              {state.printers.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-slate-800 rounded-3xl text-xs font-bold text-slate-500">
                  Todavía no cargaste impresoras 3D. Tocá &ldquo;+ Nueva Impresora&rdquo; para sumar tus máquinas.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {state.printers.map((printer) => {
                    const isPrinting = printer.status === 'printing';
                    const isMaint = printer.status === 'maintenance';
                    const borderStyle = isPrinting
                      ? 'border-emerald-500/70 bg-gradient-to-br from-slate-900 to-emerald-950/30'
                      : isMaint
                      ? 'border-rose-500/70 bg-gradient-to-br from-slate-900 to-rose-950/30'
                      : 'border-amber-500/50 bg-slate-900/90';

                    return (
                      <div key={printer.id} className={`duo-card p-3.5 flex flex-col gap-2.5 ${borderStyle}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                  isPrinting
                                    ? 'bg-emerald-400 animate-pulse'
                                    : isMaint
                                    ? 'bg-rose-400'
                                    : 'bg-amber-400'
                                }`}
                              />
                              <h4 className="font-black text-sm text-white">{printer.nickname}</h4>
                            </div>
                            <p className="text-[10px] font-bold text-slate-400">{printer.model}</p>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPrinter(printer);
                                setPrinterModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-cyan-300"
                              title="Editar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePrinter(printer.id)}
                              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-950 text-slate-500 hover:text-rose-400"
                              title="Eliminar impresora"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 min-h-[60px] flex flex-col justify-center">
                          {isPrinting ? (
                            <>
                              <span className="text-[10px] font-black uppercase text-emerald-400">
                                Imprimiendo {printer.estimatedHours ? `• ${printer.estimatedHours}` : ''}
                              </span>
                              <p className="text-xs font-extrabold text-slate-100 leading-snug mt-0.5">
                                {printer.currentJob || 'Trabajo sin título'}
                              </p>
                            </>
                          ) : isMaint ? (
                            <>
                              <span className="text-[10px] font-black uppercase text-rose-400">
                                Mantenimiento
                              </span>
                              <p className="text-xs font-bold text-rose-200/90 leading-snug mt-0.5">
                                {printer.note || 'Revisar boquilla / calibración'}
                              </p>
                            </>
                          ) : (
                            <>
                              <span className="text-[10px] font-black uppercase text-amber-400">
                                Libre — Sin producir
                              </span>
                              <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                                {printer.note || 'Lista para asignar próximo pedido'}
                              </p>
                            </>
                          )}
                        </div>

                        {printer.filament && (
                          <span className="text-[10px] font-bold text-slate-400">
                            🧵 Filamento: <strong className="text-slate-200">{printer.filament}</strong>
                          </span>
                        )}

                        <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => handleCyclePrinterStatus(printer.id, 'printing')}
                            className={`py-1 rounded-lg text-[10px] font-black flex items-center justify-center gap-0.5 ${
                              isPrinting
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-800 text-slate-400 hover:text-emerald-300'
                            }`}
                          >
                            <Play className="w-2.5 h-2.5" />
                            <span>Run</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCyclePrinterStatus(printer.id, 'idle')}
                            className={`py-1 rounded-lg text-[10px] font-black flex items-center justify-center gap-0.5 ${
                              printer.status === 'idle'
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-800 text-slate-400 hover:text-amber-300'
                            }`}
                          >
                            <PauseCircle className="w-2.5 h-2.5" />
                            <span>Libre</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCyclePrinterStatus(printer.id, 'maintenance')}
                            className={`py-1 rounded-lg text-[10px] font-black flex items-center justify-center gap-0.5 ${
                              isMaint
                                ? 'bg-rose-500 text-white'
                                : 'bg-slate-800 text-slate-400 hover:text-rose-300'
                            }`}
                          >
                            <Wrench className="w-2.5 h-2.5" />
                            <span>Mant.</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 2. Client Orders */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-cyan-400" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-white">
                    Cola de Pedidos 3D ({state.orders3d.length})
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingOrder(null);
                    setOrderModalOpen(true);
                  }}
                  className="duo-btn-orange text-white text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1 active:scale-95"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Nuevo Pedido 3D</span>
                </button>
              </div>

              {state.orders3d.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-slate-800 rounded-3xl text-xs font-bold text-slate-500">
                  No hay pedidos 3D cargados todavía.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {state.orders3d.map((order) => {
                    const pct =
                      order.quantityTotal > 0
                        ? Math.min(100, Math.round((order.quantityDone / order.quantityTotal) * 100))
                        : 0;
                    const isReady = order.stage === 'listo';
                    const assignedPrinter = state.printers.find(
                      (p) => p.id === order.assignedPrinterId
                    );

                    return (
                      <div
                        key={order.id}
                        className={`duo-card p-4 flex flex-col gap-3 ${
                          isReady ? 'border-emerald-500/70 bg-slate-900/60' : 'bg-slate-900/90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-orange-950/90 text-orange-300 border border-orange-700/60">
                                {order.client}
                              </span>
                              {order.priceArs && (
                                <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded-md bg-emerald-950/80 text-emerald-300 border border-emerald-800/60">
                                  ${order.priceArs.toLocaleString('es-AR')}
                                </span>
                              )}
                              {assignedPrinter && (
                                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                                  🖨️ {assignedPrinter.nickname}
                                </span>
                              )}
                            </div>
                            <h4 className="font-extrabold text-sm text-white mt-1">{order.title}</h4>
                            {order.note && (
                              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                                {order.note}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingOrder(order);
                                setOrderModalOpen(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-cyan-400 rounded-lg"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateState((prev) => ({
                                  ...prev,
                                  orders3d: prev.orders3d.filter((o) => o.id !== order.id)
                                }))
                              }
                              className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 bg-slate-950 rounded-full h-2.5 border border-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isReady
                                  ? 'bg-emerald-500'
                                  : 'bg-gradient-to-r from-orange-500 to-amber-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono font-black text-slate-200 shrink-0">
                            {order.quantityDone}/{order.quantityTotal}
                          </span>
                          <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700">
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderQty(order.id, -1)}
                              disabled={order.quantityDone <= 0}
                              className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-30"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderQty(order.id, 1)}
                              disabled={order.quantityDone >= order.quantityTotal}
                              className="w-6 h-6 rounded-lg flex items-center justify-center text-orange-400 hover:bg-orange-600 hover:text-white disabled:opacity-30"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-800/80">
                          <div className="flex items-center gap-1 flex-wrap">
                            {ORDER_3D_STAGES.map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => handleUpdateOrderStage(order.id, st.id)}
                                className={`text-[10px] font-black px-2 py-0.5 rounded-lg border transition-all ${
                                  order.stage === st.id
                                    ? st.colorClass
                                    : 'bg-slate-950/60 text-slate-500 border-slate-800 hover:text-slate-300'
                                }`}
                              >
                                {st.label}
                              </button>
                            ))}
                          </div>

                          {!isReady && idlePrinters.length > 0 && (
                            <div className="flex items-center gap-1">
                              {idlePrinters.slice(0, 2).map((idleP) => (
                                <button
                                  key={idleP.id}
                                  type="button"
                                  onClick={() => handleAssignOrderToPrinter(order, idleP.id)}
                                  className="text-[10px] font-black px-2 py-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-600 text-emerald-300 hover:text-slate-950 border border-emerald-700/60 flex items-center gap-1 transition-colors"
                                >
                                  <Send className="w-2.5 h-2.5" />
                                  <span>A {idleP.nickname}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        <footer className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-bold">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-orange-400" />
            <span>Jarvis 3D Farm Engine • Máquinas, Pedidos, Calculadora & Stock</span>
          </div>
        </footer>
      </div>

      <PrinterModal
        isOpen={printerModalOpen}
        initialPrinter={editingPrinter}
        onClose={() => {
          setPrinterModalOpen(false);
          setEditingPrinter(null);
        }}
        onSave={handleSavePrinter}
      />

      <Order3DModal
        isOpen={orderModalOpen}
        initialOrder={editingOrder}
        onClose={() => {
          setOrderModalOpen(false);
          setEditingOrder(null);
        }}
        onSave={handleSaveOrder}
      />
    </div>
  );
}

export default App;
