import React, { useState, useEffect } from 'react';
import { Order3D, Order3DStage, Printer3D, PrinterStatus } from '../types';
import { ORDER_3D_STAGES } from '../storage';
import { Cpu, Package, Save, X } from 'lucide-react';

interface PrinterModalProps {
  isOpen: boolean;
  initialPrinter: Printer3D | null;
  onClose: () => void;
  onSave: (printer: Omit<Printer3D, 'id'>, existingId?: string) => void;
}

export const PrinterModal: React.FC<PrinterModalProps> = ({
  isOpen,
  initialPrinter,
  onClose,
  onSave
}) => {
  const [nickname, setNickname] = useState('');
  const [model, setModel] = useState('');
  const [status, setStatus] = useState<PrinterStatus>('idle');
  const [currentJob, setCurrentJob] = useState('');
  const [filament, setFilament] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialPrinter) {
        setNickname(initialPrinter.nickname);
        setModel(initialPrinter.model);
        setStatus(initialPrinter.status);
        setCurrentJob(initialPrinter.currentJob || '');
        setFilament(initialPrinter.filament || '');
        setEstimatedHours(initialPrinter.estimatedHours || '');
        setNote(initialPrinter.note || '');
      } else {
        setNickname('');
        setModel('');
        setStatus('idle');
        setCurrentJob('');
        setFilament('');
        setEstimatedHours('');
        setNote('');
      }
    }
  }, [isOpen, initialPrinter]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return;
    onSave(
      {
        name: model.trim() || nickname.trim(),
        nickname: nickname.trim(),
        model: model.trim() || nickname.trim(),
        status,
        currentJob: currentJob.trim() || undefined,
        filament: filament.trim() || undefined,
        estimatedHours: estimatedHours.trim() || undefined,
        note: note.trim() || undefined
      },
      initialPrinter?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-orange-400" />
            <span>{initialPrinter ? `Editar ${initialPrinter.nickname}` : 'Nueva Impresora 3D'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Apodo *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Ender #1"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Modelo
              </label>
              <input
                type="text"
                placeholder="Ej: Creality Hi / Ender 3"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Estado</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'printing', label: '🟢 Imprimiendo' },
                  { id: 'idle', label: '🟡 Libre' },
                  { id: 'maintenance', label: '🔴 Mant.' }
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatus(st.id)}
                  className={`py-2 rounded-xl text-xs font-black border-2 ${
                    status === st.id
                      ? 'border-orange-400 bg-orange-950/60 text-white'
                      : 'border-slate-800 bg-slate-800/40 text-slate-400'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Trabajo actual
            </label>
            <input
              type="text"
              value={currentJob}
              onChange={(e) => setCurrentJob(e.target.value)}
              placeholder="Ej: Pieza cliente..."
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Filamento / Color
              </label>
              <input
                type="text"
                value={filament}
                onChange={(e) => setFilament(e.target.value)}
                placeholder="Ej: PLA Negro"
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Tiempo estimado
              </label>
              <input
                type="text"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="Ej: 4.5 hs"
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Nota / Mantenimiento
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej: Calibrar cama / limpiar boquilla"
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full duo-btn-orange text-white font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{initialPrinter ? 'Guardar Impresora' : 'Agregar Impresora'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

interface Order3DModalProps {
  isOpen: boolean;
  initialOrder: Order3D | null;
  onClose: () => void;
  onSave: (order: Omit<Order3D, 'id'>, existingId?: string) => void;
}

export const Order3DModal: React.FC<Order3DModalProps> = ({
  isOpen,
  initialOrder,
  onClose,
  onSave
}) => {
  const [client, setClient] = useState('');
  const [title, setTitle] = useState('');
  const [qtyTotal, setQtyTotal] = useState('1');
  const [qtyDone, setQtyDone] = useState('0');
  const [stage, setStage] = useState<Order3DStage>('en_cola');
  const [priceArs, setPriceArs] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialOrder) {
        setClient(initialOrder.client);
        setTitle(initialOrder.title);
        setQtyTotal(String(initialOrder.quantityTotal));
        setQtyDone(String(initialOrder.quantityDone));
        setStage(initialOrder.stage);
        setPriceArs(initialOrder.priceArs ? String(initialOrder.priceArs) : '');
        setNote(initialOrder.note || '');
      } else {
        setClient('');
        setTitle('');
        setQtyTotal('1');
        setQtyDone('0');
        setStage('en_cola');
        setPriceArs('');
        setNote('');
      }
    }
  }, [isOpen, initialOrder]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!client.trim() || !title.trim()) return;
    const total = Math.max(1, parseInt(qtyTotal, 10) || 1);
    const done = Math.max(0, Math.min(total, parseInt(qtyDone, 10) || 0));
    const parsedPrice = parseFloat(priceArs);

    onSave(
      {
        client: client.trim(),
        title: title.trim(),
        quantityTotal: total,
        quantityDone: done,
        stage,
        priceArs: !isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : undefined,
        assignedPrinterId: initialOrder?.assignedPrinterId,
        note: note.trim() || undefined
      },
      initialOrder?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-orange-400" />
            <span>{initialOrder ? 'Editar Pedido 3D' : 'Nuevo Pedido 3D'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Cliente *
              </label>
              <input
                type="text"
                required
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="Nombre del cliente"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Precio (ARS)
              </label>
              <input
                type="number"
                value={priceArs}
                onChange={(e) => setPriceArs(e.target.value)}
                placeholder="Opcional"
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Descripción de la pieza *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: 4 soportes de pared en PLA Negro"
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Piezas hechas
              </label>
              <input
                type="number"
                min={0}
                value={qtyDone}
                onChange={(e) => setQtyDone(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Total piezas
              </label>
              <input
                type="number"
                min={1}
                value={qtyTotal}
                onChange={(e) => setQtyTotal(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Etapa</label>
            <div className="flex flex-wrap gap-1.5">
              {ORDER_3D_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStage(st.id)}
                  className={`text-[11px] font-black px-2.5 py-1 rounded-xl border ${
                    stage === st.id
                      ? st.colorClass
                      : 'bg-slate-950 text-slate-500 border-slate-800'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Notas</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Color, detalles de entrega..."
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full duo-btn-orange text-white font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Pedido</span>
          </button>
        </form>
      </div>
    </div>
  );
};
