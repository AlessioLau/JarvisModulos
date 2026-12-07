import React, { useState, useEffect } from 'react';
import {
  BoardColumnId,
  BrainArea,
  BrainCard,
  BrainNote,
  Order3D,
  Order3DStage,
  Printer3D,
  PrinterStatus,
  SubItem
} from '../types';
import { BOARD_COLUMNS, BRAIN_AREAS, ORDER_3D_STAGES } from '../utils/storage';
import { X, Save, Plus, Trash2, Cpu, Package, BookMarked, Layers } from 'lucide-react';
import { sound } from '../utils/sound';

// 1. CARD MODAL
interface CardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (card: Omit<BrainCard, 'id' | 'createdAt' | 'completed'>, existingId?: string) => void;
  initialCard?: BrainCard | null;
  defaultColumn?: BoardColumnId;
}

export const CardModal: React.FC<CardModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialCard,
  defaultColumn = 'planificar'
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [column, setColumn] = useState<BoardColumnId>(defaultColumn);
  const [area, setArea] = useState<BrainArea>('proyectos');
  const [person, setPerson] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [subtasks, setSubtasks] = useState<SubItem[]>([]);
  const [newSub, setNewSub] = useState('');

  useEffect(() => {
    if (initialCard) {
      setTitle(initialCard.title);
      setDescription(initialCard.description || '');
      setColumn(initialCard.column);
      setArea(initialCard.area);
      setPerson(initialCard.person || '');
      setDueDate(initialCard.dueDate || '');
      setSubtasks(initialCard.subtasks || []);
    } else {
      setTitle('');
      setDescription('');
      setColumn(defaultColumn);
      setArea('proyectos');
      setPerson('');
      setDueDate('');
      setSubtasks([]);
    }
    setNewSub('');
  }, [initialCard, defaultColumn, isOpen]);

  if (!isOpen) return null;

  const addSub = () => {
    const t = newSub.trim();
    if (!t) return;
    setSubtasks([...subtasks, { id: `sub-${Date.now()}`, text: t, done: false }]);
    setNewSub('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    sound.playCheck();
    onSave(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        column,
        area,
        person: person.trim() || undefined,
        dueDate: dueDate || undefined,
        subtasks: subtasks.length > 0 ? subtasks : undefined
      },
      initialCard?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-400" />
            <span>{initialCard ? 'Editar Tarjeta' : 'Nueva Tarjeta'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">
              Columna
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {BOARD_COLUMNS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setColumn(c.id);
                  }}
                  className={`py-2 px-2 rounded-xl text-[11px] font-black border-2 transition-all ${
                    column === c.id
                      ? c.pillActive
                      : 'bg-slate-800/40 border-slate-800 text-slate-400'
                  }`}
                >
                  {c.title.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Título</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Terminar endpoint de bultos, Modelar busto..."
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-purple-400 rounded-xl px-3 py-2 text-sm font-bold text-slate-100 outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Detalle (opcional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contexto, bloqueos o notas..."
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-purple-400 rounded-xl px-3 py-2 text-xs font-semibold text-slate-100 outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">Área</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(BRAIN_AREAS).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setArea(a.id);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-black border-2 ${
                    area === a.id
                      ? a.activeBtnClass
                      : 'border-slate-800 bg-slate-800/40 text-slate-400'
                  }`}
                >
                  {a.tag}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Persona / Cliente
              </label>
              <input
                type="text"
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                placeholder="Ej: Ana, Thiago, Lobsan"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-purple-400 rounded-xl px-3 py-2 text-xs font-bold text-slate-100 outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Fecha objetivo
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-purple-400 rounded-xl px-3 py-2 text-xs font-bold text-slate-100 outline-none"
              />
            </div>
          </div>

          {/* Subtasks */}
          <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800 space-y-2">
            <label className="text-xs font-black text-slate-300 uppercase block">
              Subtareas ({subtasks.length})
            </label>
            {subtasks.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-800 text-xs"
              >
                <span className="text-slate-200 truncate">{s.text}</span>
                <button
                  type="button"
                  onClick={() => setSubtasks(subtasks.filter((x) => x.id !== s.id))}
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newSub}
                onChange={(e) => setNewSub(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSub();
                  }
                }}
                placeholder="Sumar subtarea..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-100 outline-none"
              />
              <button
                type="button"
                onClick={addSub}
                className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-black"
              >
                +
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full duo-btn-purple text-white font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Tarjeta</span>
          </button>
        </form>
      </div>
    </div>
  );
};

// 2. PRINTER 3D MODAL
interface PrinterModalProps {
  printer: Printer3D | null;
  onClose: () => void;
  onSave: (printer: Printer3D) => void;
}

export const PrinterModal: React.FC<PrinterModalProps> = ({ printer, onClose, onSave }) => {
  const [nickname, setNickname] = useState('');
  const [model, setModel] = useState('');
  const [status, setStatus] = useState<PrinterStatus>('idle');
  const [currentJob, setCurrentJob] = useState('');
  const [filament, setFilament] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (printer) {
      setNickname(printer.nickname);
      setModel(printer.model);
      setStatus(printer.status);
      setCurrentJob(printer.currentJob || '');
      setFilament(printer.filament || '');
      setEstimatedHours(printer.estimatedHours || '');
      setNote(printer.note || '');
    }
  }, [printer]);

  if (!printer) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playCheck();
    onSave({
      ...printer,
      nickname: nickname.trim() || printer.nickname,
      model: model.trim() || printer.model,
      status,
      currentJob: currentJob.trim() || undefined,
      filament: filament.trim() || undefined,
      estimatedHours: estimatedHours.trim() || undefined,
      note: note.trim() || undefined
    });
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
            <span>Editar Impresora: {printer.nickname}</span>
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
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Apodo</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Modelo</label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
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
              placeholder="Ej: Parte inferior busto Lobsan"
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
                placeholder="Ej: PLA Negro / Dorado"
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
              Nota técnica / mantenimiento
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej: Bajar 10 grados PLA, limpiar cama con Roby"
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full duo-btn-orange text-white font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Impresora</span>
          </button>
        </form>
      </div>
    </div>
  );
};

// 3. ORDER 3D MODAL
interface Order3DModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (order: Omit<Order3D, 'id'>, existingId?: string) => void;
  initialOrder?: Order3D | null;
}

export const Order3DModal: React.FC<Order3DModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialOrder
}) => {
  const [client, setClient] = useState('');
  const [title, setTitle] = useState('');
  const [quantityTotal, setQuantityTotal] = useState('1');
  const [quantityDone, setQuantityDone] = useState('0');
  const [stage, setStage] = useState<Order3DStage>('en_cola');
  const [priceArs, setPriceArs] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (initialOrder) {
      setClient(initialOrder.client);
      setTitle(initialOrder.title);
      setQuantityTotal(String(initialOrder.quantityTotal));
      setQuantityDone(String(initialOrder.quantityDone));
      setStage(initialOrder.stage);
      setPriceArs(initialOrder.priceArs ? String(initialOrder.priceArs) : '');
      setNote(initialOrder.note || '');
    } else {
      setClient('');
      setTitle('');
      setQuantityTotal('1');
      setQuantityDone('0');
      setStage('en_cola');
      setPriceArs('');
      setNote('');
    }
  }, [initialOrder, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!client.trim() || !title.trim()) return;
    const total = Math.max(1, parseInt(quantityTotal) || 1);
    const done = Math.max(0, Math.min(total, parseInt(quantityDone) || 0));
    const price = parseFloat(priceArs);

    sound.playCheck();
    onSave(
      {
        client: client.trim(),
        title: title.trim(),
        quantityTotal: total,
        quantityDone: done,
        stage,
        priceArs: !isNaN(price) && price > 0 ? price : undefined,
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
                Cliente
              </label>
              <input
                type="text"
                required
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="Lobsan, Pa, Cindy..."
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Precio ARS (opc.)
              </label>
              <input
                type="number"
                value={priceArs}
                onChange={(e) => setPriceArs(e.target.value)}
                placeholder="40000"
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Pedido / Piezas
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: 6 Bustos porta collares"
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Total piezas
              </label>
              <input
                type="number"
                min="1"
                value={quantityTotal}
                onChange={(e) => setQuantityTotal(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Ya hechas
              </label>
              <input
                type="number"
                min="0"
                value={quantityDone}
                onChange={(e) => setQuantityDone(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Etapa</label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as Order3DStage)}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            >
              {ORDER_3D_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Nota</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Colores, entrega, detalles..."
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full duo-btn-orange text-white font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Guardar Pedido</span>
          </button>
        </form>
      </div>
    </div>
  );
};

// 4. NOTE MODAL
interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (note: Omit<BrainNote, 'id' | 'updatedAt'>, existingId?: string) => void;
  initialNote?: BrainNote | null;
}

export const NoteModal: React.FC<NoteModalProps> = ({ isOpen, onClose, onSave, initialNote }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [area, setArea] = useState<BrainArea>('proyectos');

  useEffect(() => {
    if (initialNote) {
      setTitle(initialNote.title);
      setContent(initialNote.content);
      setArea(initialNote.area);
    } else {
      setTitle('');
      setContent('');
      setArea('proyectos');
    }
  }, [initialNote, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    sound.playCheck();
    onSave(
      {
        title: title.trim(),
        content: content.trim(),
        area,
        pinned: initialNote?.pinned || false
      },
      initialNote?.id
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
            <BookMarked className="w-5 h-5 text-cyan-400" />
            <span>{initialNote ? 'Editar Nota' : 'Nueva Nota / Referencia'}</span>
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
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Título</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Minuta reunión Coopta, Links útiles..."
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">Área</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(BRAIN_AREAS).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setArea(a.id)}
                  className={`px-2 py-1 rounded-xl text-[10px] font-black border-2 ${
                    area === a.id
                      ? a.activeBtnClass
                      : 'border-slate-800 bg-slate-800/40 text-slate-400'
                  }`}
                >
                  {a.tag}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Contenido
            </label>
            <textarea
              rows={6}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Notas, links, ideas..."
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-100 outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full duo-btn-cyan text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Nota</span>
          </button>
        </form>
      </div>
    </div>
  );
};
