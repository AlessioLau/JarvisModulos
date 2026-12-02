import React, { useState, useEffect } from 'react';
import { X, DollarSign, Download, Upload, RotateCcw, Trash2, Save } from 'lucide-react';
import { FinanceState } from '../types';
import { sound } from '../utils/sound';
import { format } from 'date-fns';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: FinanceState;
  onUpdateExchangeRate: (rate: number) => void;
  onImportState: (imported: FinanceState) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  state,
  onUpdateExchangeRate,
  onImportState,
  onResetDemo,
  onClearAll
}) => {
  const [rateInput, setRateInput] = useState(String(state.exchangeRate));

  useEffect(() => {
    setRateInput(String(state.exchangeRate));
  }, [state.exchangeRate, isOpen]);

  if (!isOpen) return null;

  const handleSaveRate = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(rateInput);
    if (isNaN(num) || num <= 0) return;
    sound.playCoin();
    onUpdateExchangeRate(num);
    onClose();
  };

  const handleExport = () => {
    sound.playClick();
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `jarvis_finanzas_backup_${format(new Date(), 'yyyy-MM-dd')}.json`);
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
        const parsed = JSON.parse(ev.target?.result as string) as FinanceState;
        if (typeof parsed.exchangeRate === 'number' && Array.isArray(parsed.transactions)) {
          onImportState(parsed);
          sound.playGoalComplete();
          alert('¡Backup financiero importado con éxito!');
          onClose();
        } else {
          alert('El archivo no corresponde a un backup válido de Jarvis Finanzas.');
        }
      } catch {
        alert('Archivo JSON no válido.');
      }
    };
    reader.readAsText(file);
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
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <span>Cotización USD & Backups</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Exchange Rate Form */}
        <form onSubmit={handleSaveRate} className="flex flex-col gap-3">
          <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800">
            <label className="text-xs font-black text-emerald-300 uppercase block mb-1">
              Cotización de referencia (1 USD = ? ARS)
            </label>
            <p className="text-[11px] text-slate-400 font-medium mb-2.5">
              Usá el valor del Dólar MEP, Blue u Oficial que prefieras para unificar tus totales.
            </p>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black text-slate-400 text-sm">$</span>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                className="flex-1 bg-slate-900 border-2 border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-lg font-mono font-black text-white outline-none"
              />
              <button
                type="submit"
                className="duo-btn-emerald text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs flex items-center gap-1 active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>Guardar</span>
              </button>
            </div>
          </div>
        </form>

        {/* Backup Export/Import */}
        <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 flex flex-col gap-2.5">
          <span className="text-xs font-black text-slate-300 uppercase">
            Sincronización Manual PC ↔ Celular
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-extrabold text-xs flex items-center justify-center gap-1.5 border border-slate-700"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>Exportar JSON</span>
            </button>
            <label className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-extrabold text-xs flex items-center justify-center gap-1.5 border border-slate-700 cursor-pointer">
              <Upload className="w-4 h-4 text-indigo-400" />
              <span>Importar JSON</span>
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => {
              if (confirm('¿Cargar nuevamente los datos de ejemplo?')) {
                onResetDemo();
                onClose();
              }
            }}
            className="text-slate-400 hover:text-amber-300 font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar ejemplo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (
                confirm(
                  '¿Vaciar TODOS los movimientos, presupuestos, metas y cuotas para empezar en cero?'
                )
              ) {
                onClearAll();
                onClose();
              }
            }}
            className="text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Empezar en cero</span>
          </button>
        </div>
      </div>
    </div>
  );
};
