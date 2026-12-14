import React, { useState } from 'react';
import { FilamentStockItem, Order3D, Order3DStage, Printer3D, PrinterStatus } from '../types';
import { ORDER_3D_STAGES } from '../utils/storage';
import {
  Cpu,
  Plus,
  Minus,
  Pencil,
  Trash2,
  Wrench,
  Play,
  PauseCircle,
  Package,
  Send,
  Calculator,
  Disc3
} from 'lucide-react';
import { sound } from '../utils/sound';
import { triggerOrderCompleteConfetti } from '../utils/confetti';
import { Calculator3D } from './Calculator3D';
import { FilamentStockPanel } from './FilamentStockPanel';

interface Farm3DPanelProps {
  printers: Printer3D[];
  orders: Order3D[];
  filamentStock: FilamentStockItem[];
  onEditPrinter: (printer: Printer3D) => void;
  onCyclePrinterStatus: (printerId: string, nextStatus: PrinterStatus) => void;
  onAddOrder: () => void;
  onEditOrder: (order: Order3D) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateOrderQty: (orderId: string, delta: number) => void;
  onUpdateOrderStage: (orderId: string, stage: Order3DStage) => void;
  onAssignOrderToPrinter: (order: Order3D, printerId: string) => void;
  onUpdateFilamentStock: (nextStock: FilamentStockItem[]) => void;
}

export const Farm3DPanel: React.FC<Farm3DPanelProps> = ({
  printers,
  orders,
  filamentStock,
  onEditPrinter,
  onCyclePrinterStatus,
  onAddOrder,
  onEditOrder,
  onDeleteOrder,
  onUpdateOrderQty,
  onUpdateOrderStage,
  onAssignOrderToPrinter,
  onUpdateFilamentStock
}) => {
  const [subTab, setSubTab] = useState<'machines' | 'calculator' | 'stock'>('machines');
  const printingCount = printers.filter((p) => p.status === 'printing').length;
  const idlePrinters = printers.filter((p) => p.status === 'idle');
  const lowStockCount = filamentStock.filter((f) => f.gramsRemaining <= f.lowThreshold).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Sub-tabs switcher */}
      <div className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-2xl border-2 border-slate-800 w-fit flex-wrap">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSubTab('machines');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
            subTab === 'machines'
              ? 'bg-orange-500 text-slate-950 shadow-duo-orange'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Máquinas & Pedidos</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSubTab('calculator');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
            subTab === 'calculator'
              ? 'bg-orange-500 text-slate-950 shadow-duo-orange'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>Calculadora Costos</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSubTab('stock');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
            subTab === 'stock'
              ? 'bg-orange-500 text-slate-950 shadow-duo-orange'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Disc3 className="w-3.5 h-3.5" />
          <span>Stock Filamentos</span>
          {lowStockCount > 0 && (
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                subTab === 'stock'
                  ? 'bg-black/25 text-slate-950'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
              }`}
            >
              {lowStockCount}
            </span>
          )}
        </button>
      </div>

      {subTab === 'calculator' && <Calculator3D />}

      {subTab === 'stock' && (
        <FilamentStockPanel stock={filamentStock} onUpdateStock={onUpdateFilamentStock} />
      )}

      {subTab === 'machines' && (
        <>
      {/* 1. PRINTERS GRID */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-orange-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Granja de Impresoras 3D
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                {printingCount}/{printers.length} máquinas produciendo en este momento
              </p>
            </div>
          </div>

          <span
            className={`text-xs font-mono font-black px-3 py-1 rounded-full border ${
              printingCount === printers.length
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : printingCount > 0
                ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            ⚡ {Math.round((printingCount / Math.max(1, printers.length)) * 100)}% Capacidad
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {printers.map((printer) => {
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

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onEditPrinter(printer);
                    }}
                    className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-cyan-300"
                    title="Editar trabajo / filamento"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Current Job / Note */}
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
                        {printer.note || 'Asigná un pedido de la cola abajo'}
                      </p>
                    </>
                  )}
                </div>

                {printer.filament && (
                  <span className="text-[10px] font-bold text-slate-400">
                    🧵 Filamento: <strong className="text-slate-200">{printer.filament}</strong>
                  </span>
                )}

                {/* Quick Status Switcher */}
                <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playCheck();
                      onCyclePrinterStatus(printer.id, 'printing');
                    }}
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
                    onClick={() => {
                      sound.playClick();
                      onCyclePrinterStatus(printer.id, 'idle');
                    }}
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
                    onClick={() => {
                      sound.playClick();
                      onCyclePrinterStatus(printer.id, 'maintenance');
                    }}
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
      </section>

      {/* 2. CLIENT ORDERS QUEUE */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Cola de Pedidos 3D por Cliente
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                Seguimiento de piezas, etapa y asignación rápida a impresoras libres
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onAddOrder();
            }}
            className="duo-btn-orange text-white text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Nuevo Pedido 3D</span>
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-8 border-2 border-dashed border-slate-800 rounded-2xl text-xs font-bold text-slate-500">
            No hay pedidos 3D cargados todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {orders.map((order) => {
              const pct =
                order.quantityTotal > 0
                  ? Math.min(100, Math.round((order.quantityDone / order.quantityTotal) * 100))
                  : 0;
              const isReady = order.stage === 'listo';
              const assignedPrinter = printers.find((p) => p.id === order.assignedPrinterId);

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
                          sound.playClick();
                          onEditOrder(order);
                        }}
                        className="p-1.5 text-slate-500 hover:text-cyan-400 rounded-lg"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onDeleteOrder(order.id);
                        }}
                        className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Pieces progress + stepper */}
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
                        onClick={() => {
                          sound.playClick();
                          onUpdateOrderQty(order.id, -1);
                        }}
                        disabled={order.quantityDone <= 0}
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-30"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const willFinish = order.quantityDone + 1 >= order.quantityTotal;
                          if (willFinish) {
                            sound.playCelebrate();
                            triggerOrderCompleteConfetti();
                          } else {
                            sound.playCheck();
                          }
                          onUpdateOrderQty(order.id, 1);
                        }}
                        disabled={order.quantityDone >= order.quantityTotal}
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-orange-400 hover:bg-orange-600 hover:text-white disabled:opacity-30"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Stage pills + Quick Assign to Idle Printer */}
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-800/80">
                    <div className="flex items-center gap-1 flex-wrap">
                      {ORDER_3D_STAGES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            if (st.id === 'listo' && order.stage !== 'listo') {
                              sound.playCelebrate();
                              triggerOrderCompleteConfetti();
                            } else {
                              sound.playClick();
                            }
                            onUpdateOrderStage(order.id, st.id);
                          }}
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
                            onClick={() => {
                              sound.playCheck();
                              onAssignOrderToPrinter(order, idleP.id);
                            }}
                            className="text-[10px] font-black px-2 py-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-600 text-emerald-300 hover:text-slate-950 border border-emerald-700/60 flex items-center gap-1 transition-colors"
                            title={`Poner a imprimir en ${idleP.nickname}`}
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
        </>
      )}
    </div>
  );
};
