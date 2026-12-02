import React, { useState, useEffect } from 'react';
import { X, PiggyBank, Save, Coins } from 'lucide-react';
import { Currency, SavingsGoal } from '../types';
import { FinanceIcon } from './FinanceIcon';
import { sound } from '../utils/sound';
import { formatMoney } from '../utils/currency';

const GOAL_ICONS = ['shield', 'laptop', 'plane', 'piggy-bank', 'home', 'car', 'gift', 'sparkles'];
const GOAL_COLORS = [
  { id: 'emerald', label: 'Esmeralda', dot: 'bg-emerald-400' },
  { id: 'cyan', label: 'Cian', dot: 'bg-cyan-400' },
  { id: 'purple', label: 'Violeta', dot: 'bg-purple-400' },
  { id: 'amber', label: 'Dorado', dot: 'bg-amber-400' }
];

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (goal: Omit<SavingsGoal, 'id'>, existingId?: string) => void;
  initialGoal?: SavingsGoal | null;
}

export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialGoal
}) => {
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [icon, setIcon] = useState('shield');
  const [color, setColor] = useState('emerald');

  useEffect(() => {
    if (initialGoal) {
      setTitle(initialGoal.title);
      setTargetAmount(String(initialGoal.targetAmount));
      setCurrentAmount(String(initialGoal.currentAmount));
      setCurrency(initialGoal.currency);
      setIcon(initialGoal.icon);
      setColor(initialGoal.color);
    } else {
      setTitle('');
      setTargetAmount('');
      setCurrentAmount('0');
      setCurrency('USD');
      setIcon('shield');
      setColor('emerald');
    }
  }, [initialGoal, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const current = parseFloat(currentAmount) || 0;
    if (!title.trim() || isNaN(target) || target <= 0) return;

    sound.playCoin();
    onSave(
      {
        title: title.trim(),
        targetAmount: target,
        currentAmount: Math.max(0, current),
        currency,
        icon,
        color
      },
      initialGoal?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-emerald-400" />
            <span>{initialGoal ? 'Editar Meta de Ahorro' : 'Nueva Meta de Ahorro'}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Nombre de la Meta
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Fondo de Emergencia, Viaje, PC Nueva"
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2 text-sm font-bold text-slate-100 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Objetivo
              </label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="1000"
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
                Ahorrado Actual
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-3 py-2 text-sm font-mono font-black text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">
              Moneda de la Meta
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['USD', 'ARS'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCurrency(curr);
                  }}
                  className={`py-2 rounded-xl text-xs font-black border-2 transition-all ${
                    currency === curr
                      ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                      : 'border-slate-800 bg-slate-800/40 text-slate-400'
                  }`}
                >
                  {curr === 'USD' ? '💵 Dólares (USD)' : '🇦🇷 Pesos (ARS)'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1.5 uppercase">
              Icono y Color
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {GOAL_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIcon(ic);
                  }}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border-2 ${
                    icon === ic
                      ? 'border-emerald-400 bg-emerald-950 text-emerald-300'
                      : 'border-slate-800 bg-slate-800/40 text-slate-400'
                  }`}
                >
                  <FinanceIcon name={ic} className="w-4 h-4" />
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {GOAL_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setColor(c.id);
                  }}
                  className={`py-1.5 px-2 rounded-xl border-2 text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                    color === c.id
                      ? 'border-white bg-slate-800 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full duo-btn-emerald text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Meta</span>
          </button>
        </form>
      </div>
    </div>
  );
};

interface DepositGoalModalProps {
  goal: SavingsGoal | null;
  onClose: () => void;
  onConfirmDeposit: (goalId: string, amount: number, registerAsTransaction: boolean) => void;
}

export const DepositGoalModal: React.FC<DepositGoalModalProps> = ({
  goal,
  onClose,
  onConfirmDeposit
}) => {
  const [amount, setAmount] = useState('');
  const [registerTx, setRegisterTx] = useState(true);

  useEffect(() => {
    setAmount('');
    setRegisterTx(true);
  }, [goal]);

  if (!goal) return null;

  const missing = Math.max(0, goal.targetAmount - goal.currentAmount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    onConfirmDeposit(goal.id, num, registerTx);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900 border-2 border-emerald-500/60 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-emerald-400" />
            <span>Aportar a {goal.title}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <p className="text-xs font-bold text-slate-400">
            Faltan{' '}
            <span className="text-emerald-300 font-mono">
              {formatMoney(missing, goal.currency)}
            </span>{' '}
            para completar esta meta.
          </p>

          <div>
            <label className="text-xs font-black text-slate-300 block mb-1 uppercase">
              Monto a sumar ({goal.currency})
            </label>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Ej: ${goal.currency === 'USD' ? '50' : '50000'}`}
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-lg font-mono font-black text-white outline-none"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={registerTx}
              onChange={(e) => setRegisterTx(e.target.checked)}
              className="w-4 h-4 accent-emerald-500 rounded"
            />
            <span className="text-xs font-bold text-slate-300">
              Registrar también como movimiento de Ahorro del mes
            </span>
          </label>

          <button
            type="submit"
            className="w-full duo-btn-emerald text-slate-950 font-black py-3 rounded-2xl text-sm flex items-center justify-center gap-2 active:scale-95"
          >
            <Coins className="w-4 h-4" />
            <span>Confirmar Aporte</span>
          </button>
        </form>
      </div>
    </div>
  );
};
