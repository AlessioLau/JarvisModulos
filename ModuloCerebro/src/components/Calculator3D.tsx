import React, { useState } from 'react';
import { Calculator, Copy, Check, Sparkles, DollarSign, Clock, Scale, Wrench } from 'lucide-react';
import { sound } from '../utils/sound';

export const Calculator3D: React.FC = () => {
  const [pieceName, setPieceName] = useState('Reloj personalizado / Busto');
  const [grams, setGrams] = useState('120');
  const [spoolPrice, setSpoolPrice] = useState('22000');
  const [printHours, setPrintHours] = useState('4.5');
  const [hourCost, setHourCost] = useState('350'); // luz + desgaste máquina/boquilla
  const [extraCost, setExtraCost] = useState('3500'); // ej. máquina de reloj, imanes, packaging
  const [failMarginPct, setFailMarginPct] = useState('10'); // % desperdicio / fallos
  const [retailMult, setRetailMult] = useState('2.8');
  const [wholesaleMult, setWholesaleMult] = useState('1.8');
  const [quantity, setQuantity] = useState('1');
  const [copied, setCopied] = useState(false);

  const g = Math.max(0, Number(grams) || 0);
  const sp = Math.max(0, Number(spoolPrice) || 0);
  const hrs = Math.max(0, Number(printHours) || 0);
  const hc = Math.max(0, Number(hourCost) || 0);
  const ext = Math.max(0, Number(extraCost) || 0);
  const failPct = Math.max(0, Number(failMarginPct) || 0);
  const rMult = Math.max(1, Number(retailMult) || 1);
  const wMult = Math.max(1, Number(wholesaleMult) || 1);
  const qty = Math.max(1, Math.round(Number(quantity) || 1));

  const materialCost = (g / 1000) * sp;
  const energyWearCost = hrs * hc;
  const subtotalBase = materialCost + energyWearCost + ext;
  const failBuffer = subtotalBase * (failPct / 100);
  const unitRealCost = Math.round(subtotalBase + failBuffer);

  const unitRetail = Math.round((unitRealCost * rMult) / 100) * 100;
  const unitWholesale = Math.round((unitRealCost * wMult) / 100) * 100;

  const totalCost = unitRealCost * qty;
  const totalRetail = unitRetail * qty;
  const totalWholesale = unitWholesale * qty;
  const netProfitRetail = totalRetail - totalCost;
  const netProfitWholesale = totalWholesale - totalCost;

  const fmt = (n: number) => `$${n.toLocaleString('es-AR')}`;

  const handleCopyQuote = () => {
    sound.playCheck();
    const text = `🖨️ Presupuesto 3D — ${pieceName || 'Pieza 3D'}
• Cantidad: ${qty} u.
• Precio Minorista: ${fmt(unitRetail)} c/u${qty > 1 ? ` (Total: ${fmt(totalRetail)})` : ''}
• Precio Revendedor / Mayorista: ${fmt(unitWholesale)} c/u${qty > 1 ? ` (Total: ${fmt(totalWholesale)})` : ''}
(Costo base estimado interno: ${fmt(unitRealCost)} c/u — ${g}g PLA, ${hrs}hs)`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const applyPreset = (
    name: string,
    gVal: string,
    hVal: string,
    eVal: string
  ) => {
    sound.playClick();
    setPieceName(name);
    setGrams(gVal);
    setPrintHours(hVal);
    setExtraCost(eVal);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Inputs */}
      <div className="lg:col-span-7 duo-card p-4 sm:p-5 bg-slate-900/90 flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-orange-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Calculadora de Costos & Presupuestos 3D
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                Calculá costo real + precio minorista y revendedor en segundos
              </p>
            </div>
          </div>
        </div>

        {/* Presets rápidos */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-black uppercase text-slate-500 mr-1">Presets:</span>
          <button
            type="button"
            onClick={() => applyPreset('Reloj pared 3D', '140', '4.5', '3500')}
            className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-orange-500/20 text-slate-300 hover:text-orange-300 border border-slate-700"
          >
            ⏰ Reloj (140g + máq.)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('Vaso / Mate 3D', '160', '5.5', '1500')}
            className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-orange-500/20 text-slate-300 hover:text-orange-300 border border-slate-700"
          >
            🍺 Vaso/Mate (160g)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('Busto porta collares', '110', '4', '0')}
            className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-orange-500/20 text-slate-300 hover:text-orange-300 border border-slate-700"
          >
            🗿 Busto (110g)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('Llavero / Sello', '25', '0.8', '300')}
            className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-orange-500/20 text-slate-300 hover:text-orange-300 border border-slate-700"
          >
            🔑 Chico (25g)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2 flex gap-2">
            <div className="flex-1">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                Nombre de la pieza / trabajo
              </label>
              <input
                type="text"
                value={pieceName}
                onChange={(e) => setPieceName(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
            </div>
            <div className="w-24">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                Cant. (u)
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-xs font-mono font-black text-white outline-none text-center"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 mb-1">
              <Scale className="w-3 h-3 text-orange-400" /> Gramos PLA por pieza (g)
            </label>
            <input
              type="number"
              min={0}
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 mb-1">
              <DollarSign className="w-3 h-3 text-emerald-400" /> Precio Rollo 1kg (ARS)
            </label>
            <input
              type="number"
              min={0}
              step={500}
              value={spoolPrice}
              onChange={(e) => setSpoolPrice(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 mb-1">
              <Clock className="w-3 h-3 text-cyan-400" /> Horas de impresión
            </label>
            <input
              type="number"
              min={0}
              step={0.5}
              value={printHours}
              onChange={(e) => setPrintHours(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 mb-1">
              <Wrench className="w-3 h-3 text-amber-400" /> Luz + Desgaste / hora (ARS)
            </label>
            <input
              type="number"
              min={0}
              step={50}
              value={hourCost}
              onChange={(e) => setHourCost(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              Extras por pieza (reloj, imán, caja)
            </label>
            <input
              type="number"
              min={0}
              step={100}
              value={extraCost}
              onChange={(e) => setExtraCost(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              Margen fallos / desperdicio (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={failMarginPct}
              onChange={(e) => setFailMarginPct(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-orange-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
            />
          </div>
        </div>

        {/* Multipliers */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
          <div>
            <label className="block text-[10px] font-black uppercase text-emerald-400 mb-1">
              Multiplicador Minorista (x)
            </label>
            <input
              type="number"
              min={1}
              step={0.1}
              value={retailMult}
              onChange={(e) => setRetailMult(e.target.value)}
              className="w-full bg-slate-950 border-2 border-emerald-800/70 focus:border-emerald-400 rounded-xl px-3 py-1.5 text-sm font-mono font-black text-emerald-300 outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-cyan-400 mb-1">
              Multiplicador Mayorista (x)
            </label>
            <input
              type="number"
              min={1}
              step={0.1}
              value={wholesaleMult}
              onChange={(e) => setWholesaleMult(e.target.value)}
              className="w-full bg-slate-950 border-2 border-cyan-800/70 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-sm font-mono font-black text-cyan-300 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Right: Results Card */}
      <div className="lg:col-span-5 duo-card p-4 sm:p-5 bg-gradient-to-br from-slate-900 via-slate-900 to-orange-950/30 border-orange-500/40 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-400" />
            <h4 className="text-xs font-black uppercase tracking-wider text-orange-300">
              Resultado del Presupuesto {qty > 1 ? `(${qty} unidades)` : '(1 unidad)'}
            </h4>
          </div>

          {/* Breakdown */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400 font-semibold">
              <span>Material ({g}g PLA)</span>
              <span className="font-mono text-slate-200">{fmt(Math.round(materialCost))}</span>
            </div>
            <div className="flex justify-between text-slate-400 font-semibold">
              <span>Luz + Desgaste ({hrs}hs)</span>
              <span className="font-mono text-slate-200">{fmt(Math.round(energyWearCost))}</span>
            </div>
            <div className="flex justify-between text-slate-400 font-semibold">
              <span>Extras / Accesorios</span>
              <span className="font-mono text-slate-200">{fmt(Math.round(ext))}</span>
            </div>
            <div className="flex justify-between text-slate-400 font-semibold">
              <span>Colchón fallos ({failPct}%)</span>
              <span className="font-mono text-slate-200">{fmt(Math.round(failBuffer))}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-800 font-black text-amber-300">
              <span>COSTO REAL UNITARIO</span>
              <span className="font-mono text-sm">{fmt(unitRealCost)}</span>
            </div>
            {qty > 1 && (
              <div className="flex justify-between text-[11px] font-bold text-slate-400">
                <span>Costo total ({qty}u)</span>
                <span className="font-mono text-slate-200">{fmt(totalCost)}</span>
              </div>
            )}
          </div>

          {/* Minorista */}
          <div className="bg-emerald-950/50 border-2 border-emerald-500/50 rounded-2xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase text-emerald-300">
                Precio Minorista ({rMult}x)
              </span>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-700/60">
                Ganancia: +{fmt(netProfitRetail)}
              </span>
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-2xl font-mono font-black text-white">
                {fmt(unitRetail)}
                <span className="text-xs font-sans text-slate-400 font-bold"> / u</span>
              </p>
              {qty > 1 && (
                <span className="text-xs font-mono font-black text-emerald-300">
                  Total: {fmt(totalRetail)}
                </span>
              )}
            </div>
          </div>

          {/* Mayorista */}
          <div className="bg-cyan-950/50 border-2 border-cyan-500/40 rounded-2xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase text-cyan-300">
                Precio Revendedor ({wMult}x)
              </span>
              <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded-full border border-cyan-700/60">
                Ganancia: +{fmt(netProfitWholesale)}
              </span>
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-xl font-mono font-black text-white">
                {fmt(unitWholesale)}
                <span className="text-xs font-sans text-slate-400 font-bold"> / u</span>
              </p>
              {qty > 1 && (
                <span className="text-xs font-mono font-black text-cyan-300">
                  Total: {fmt(totalWholesale)}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyQuote}
          className="w-full duo-btn-orange text-white font-black text-xs py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-95"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" />
              <span>¡Presupuesto copiado al portapapeles!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copiar Presupuesto para WhatsApp</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
