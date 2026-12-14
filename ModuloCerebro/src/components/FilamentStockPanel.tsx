import React, { useState } from 'react';
import { FilamentStockItem } from '../types';
import { push3DItemToSaludShoppingList } from '../utils/storage';
import {
  AlertTriangle,
  Plus,
  Minus,
  ShoppingCart,
  Trash2,
  Check,
  Disc3,
  RotateCcw
} from 'lucide-react';
import { sound } from '../utils/sound';

interface FilamentStockPanelProps {
  stock: FilamentStockItem[];
  onUpdateStock: (nextStock: FilamentStockItem[]) => void;
}

export const FilamentStockPanel: React.FC<FilamentStockPanelProps> = ({
  stock,
  onUpdateStock
}) => {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [material, setMaterial] = useState('PLA');
  const [colorHex, setColorHex] = useState('#22d3ee');
  const [isAccessory, setIsAccessory] = useState(false);
  const [amount, setAmount] = useState('1000');
  const [price, setPrice] = useState('22000');
  const [pushedIds, setPushedIds] = useState<Record<string, boolean>>({});

  const lowStockItems = stock.filter((s) => s.gramsRemaining <= s.lowThreshold);

  const adjustAmount = (id: string, delta: number) => {
    sound.playClick();
    onUpdateStock(
      stock.map((item) => {
        if (item.id !== id) return item;
        const nextVal = Math.max(0, item.gramsRemaining + delta);
        return { ...item, gramsRemaining: nextVal };
      })
    );
  };

  const refillSpool = (id: string) => {
    sound.playCheck();
    onUpdateStock(
      stock.map((item) => {
        if (item.id !== id) return item;
        return { ...item, gramsRemaining: item.maxCapacity };
      })
    );
  };

  const handleDelete = (id: string) => {
    sound.playClick();
    onUpdateStock(stock.filter((s) => s.id !== id));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    sound.playCheck();
    const numAmt = Math.max(0, Number(amount) || (isAccessory ? 5 : 1000));
    const newItem: FilamentStockItem = {
      id: `stk-${Date.now()}`,
      name: name.trim(),
      material: isAccessory ? 'Repuesto/Insumo' : material,
      colorHex,
      gramsRemaining: numAmt,
      maxCapacity: Math.max(numAmt, isAccessory ? 5 : 1000),
      spoolPriceArs: Math.max(0, Number(price) || 0),
      lowThreshold: isAccessory ? 1 : 250,
      isAccessory,
      unit: isAccessory ? 'u' : 'g'
    };
    onUpdateStock([newItem, ...stock]);
    setName('');
    setAdding(false);
  };

  const handleSendToShopping = (item: FilamentStockItem) => {
    const qtyLabel = item.isAccessory ? 'Reponer stock' : '1 rollo (1kg)';
    const added = push3DItemToSaludShoppingList(
      `Comprar ${item.name}`,
      qtyLabel,
      item.spoolPriceArs || undefined
    );
    sound.playCheck();
    setPushedIds((prev) => ({ ...prev, [item.id]: true }));
    if (!added) {
      // already exists in shopping list, still show feedback
    }
    setTimeout(() => {
      setPushedIds((prev) => ({ ...prev, [item.id]: false }));
    }, 2500);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header + Low stock alert */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Disc3 className="w-5 h-5 text-orange-400" />
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              Stock de Filamentos & Repuestos 3D
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Controlá gramos restantes y mandá faltantes directo a la Lista de Compras
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setAdding((v) => !v);
          }}
          className="duo-btn-orange text-white text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1 active:scale-95"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Nuevo Insumo</span>
        </button>
      </div>

      {lowStockItems.length > 0 && (
        <div className="bg-amber-950/50 border-2 border-amber-500/60 rounded-2xl p-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <p className="text-xs font-bold text-amber-200">
              <strong className="font-black text-amber-300">
                {lowStockItems.length} insumo{lowStockItems.length > 1 ? 's' : ''} en stock bajo:
              </strong>{' '}
              {lowStockItems.map((i) => i.name).join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Add Form */}
      {adding && (
        <form
          onSubmit={handleAdd}
          className="duo-card p-4 bg-slate-900 border-orange-500/50 grid grid-cols-1 sm:grid-cols-6 gap-2.5"
        >
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              Nombre / Color
            </label>
            <input
              type="text"
              required
              placeholder="Ej: PLA Rojo Fuego / Boquilla 0.6"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              Tipo
            </label>
            <select
              value={isAccessory ? 'acc' : material}
              onChange={(e) => {
                if (e.target.value === 'acc') {
                  setIsAccessory(true);
                  setAmount('3');
                } else {
                  setIsAccessory(false);
                  setMaterial(e.target.value);
                  setAmount('1000');
                }
              }}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-2 py-1.5 text-xs font-bold text-white outline-none"
            >
              <option value="PLA">PLA</option>
              <option value="PLA Silk">PLA Silk</option>
              <option value="PETG">PETG</option>
              <option value="TPU">TPU</option>
              <option value="acc">Repuesto / Accesorio</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              Stock ({isAccessory ? 'u' : 'g'})
            </label>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              Precio est. ARS
            </label>
            <input
              type="number"
              min={0}
              step={500}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white outline-none"
            />
          </div>

          <div className="flex items-end gap-2">
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              className="w-9 h-8 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer shrink-0"
              title="Color identificador"
            />
            <button
              type="submit"
              className="flex-1 bg-orange-500 hover:bg-orange-400 text-slate-950 font-black text-xs py-2 rounded-xl"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      {/* Grid of Stock */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {stock.map((item) => {
          const isLow = item.gramsRemaining <= item.lowThreshold;
          const pct = Math.min(
            100,
            Math.round((item.gramsRemaining / Math.max(1, item.maxCapacity)) * 100)
          );
          const unit = item.unit || (item.isAccessory ? 'u' : 'g');
          const stepSmall = item.isAccessory ? 1 : 100;
          const pushed = pushedIds[item.id];

          return (
            <div
              key={item.id}
              className={`duo-card p-3.5 flex flex-col gap-3 ${
                isLow
                  ? 'border-amber-500/70 bg-gradient-to-br from-slate-900 to-amber-950/30'
                  : 'bg-slate-900/90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full border-2 border-white/25 shrink-0 shadow-inner"
                    style={{ backgroundColor: item.colorHex }}
                  />
                  <div className="min-w-0">
                    <h4 className="font-black text-sm text-white truncate">{item.name}</h4>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-400">{item.material}</span>
                      {item.spoolPriceArs > 0 && (
                        <span className="text-[10px] font-mono font-bold text-slate-500">
                          • ~${item.spoolPriceArs.toLocaleString('es-AR')}
                        </span>
                      )}
                      {isLow && (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Bajo
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-1 text-slate-600 hover:text-rose-400 rounded-lg"
                  title="Eliminar insumo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono font-black">
                  <span className={isLow ? 'text-amber-300' : 'text-slate-200'}>
                    {item.gramsRemaining}
                    {unit}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    de {item.maxCapacity}
                    {unit} ({pct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-950 rounded-full h-2.5 border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isLow ? 'bg-amber-500' : 'bg-gradient-to-r from-orange-500 to-cyan-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustAmount(item.id, -stepSmall)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 text-[10px] font-mono font-black flex items-center gap-0.5"
                    title={`Descontar ${stepSmall}${unit}`}
                  >
                    <Minus className="w-2.5 h-2.5" />
                    {stepSmall}
                    {unit}
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustAmount(item.id, stepSmall)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 text-[10px] font-mono font-black flex items-center gap-0.5"
                    title={`Sumar ${stepSmall}${unit}`}
                  >
                    <Plus className="w-2.5 h-2.5" />
                    {stepSmall}
                    {unit}
                  </button>
                  <button
                    type="button"
                    onClick={() => refillSpool(item.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500/20 text-slate-400 hover:text-cyan-300"
                    title="Rollo nuevo / Llenar stock"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSendToShopping(item)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 transition-all border ${
                    pushed
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : isLow
                      ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/50'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                  title="Enviar a Lista de Compras (Módulo Salud)"
                >
                  {pushed ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>En Compras</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-3 h-3" />
                      <span>+ Comprar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
