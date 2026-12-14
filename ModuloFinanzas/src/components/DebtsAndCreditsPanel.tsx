import React, { useState } from 'react';
import { CreditLoan, Currency, DebtItem } from '../types';
import { convertAmount, formatMoney } from '../utils/currency';
import { Users, Landmark, Plus, Check, Trash2, Split, Coins } from 'lucide-react';
import { sound } from '../utils/sound';
import { triggerSmallPop } from '../utils/confetti';
import { format } from 'date-fns';

interface DebtsAndCreditsPanelProps {
  debts: DebtItem[];
  credits: CreditLoan[];
  displayCurrency: Currency;
  exchangeRate: number;
  onAddDebts: (items: Omit<DebtItem, 'id'>[]) => void;
  onToggleSettleDebt: (debt: DebtItem) => void;
  onDeleteDebt: (id: string) => void;
  onAddCredit: (credit: Omit<CreditLoan, 'id'>) => void;
  onPayCredit: (creditId: string, amount: number) => void;
  onDeleteCredit: (id: string) => void;
}

export const DebtsAndCreditsPanel: React.FC<DebtsAndCreditsPanelProps> = ({
  debts,
  credits,
  displayCurrency,
  exchangeRate,
  onAddDebts,
  onToggleSettleDebt,
  onDeleteDebt,
  onAddCredit,
  onPayCredit,
  onDeleteCredit
}) => {
  const [mode, setMode] = useState<'none' | 'debt' | 'split' | 'credit'>('none');

  // Single Debt form
  const [person, setPerson] = useState('');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('ARS');
  const [direction, setDirection] = useState<'owed_to_me' | 'i_owe'>('owed_to_me');

  // Split form (Tricount style)
  const [splitDesc, setSplitDesc] = useState('');
  const [splitTotal, setSplitTotal] = useState('');
  const [splitPeople, setSplitPeople] = useState('');
  const [includeMe, setIncludeMe] = useState(true);

  // Credit form
  const [credProvider, setCredProvider] = useState('');
  const [credTotal, setCredTotal] = useState('');

  const openOwedToMe = debts
    .filter((d) => !d.settled && d.direction === 'owed_to_me')
    .reduce((s, d) => s + convertAmount(d.amount, d.currency, displayCurrency, exchangeRate), 0);

  const openIOwe = debts
    .filter((d) => !d.settled && d.direction === 'i_owe')
    .reduce((s, d) => s + convertAmount(d.amount, d.currency, displayCurrency, exchangeRate), 0);

  const totalCreditsRemaining = credits.reduce(
    (s, c) =>
      s +
      convertAmount(
        Math.max(0, c.totalAmount - c.paidAmount),
        c.currency,
        displayCurrency,
        exchangeRate
      ),
    0
  );

  const handleCreateDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!person.trim() || isNaN(num) || num <= 0) return;
    sound.playCoin();
    onAddDebts([
      {
        person: person.trim(),
        description: desc.trim() || 'Préstamo / Pendiente',
        amount: num,
        currency,
        direction,
        settled: false,
        date: format(new Date(), 'yyyy-MM-dd')
      }
    ]);
    setPerson('');
    setDesc('');
    setAmount('');
    setMode('none');
  };

  const handleCreateSplit = (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(splitTotal);
    const names = splitPeople
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!splitDesc.trim() || isNaN(total) || total <= 0 || names.length === 0) return;

    const divisor = includeMe ? names.length + 1 : names.length;
    const share = Math.round(total / divisor);
    const todayStr = format(new Date(), 'yyyy-MM-dd');

    sound.playCoin();
    triggerSmallPop();
    onAddDebts(
      names.map((n) => ({
        person: n,
        description: `${splitDesc.trim()} (Split ${divisor} pers.)`,
        amount: share,
        currency: 'ARS',
        direction: 'owed_to_me',
        settled: false,
        date: todayStr
      }))
    );

    setSplitDesc('');
    setSplitTotal('');
    setSplitPeople('');
    setMode('none');
  };

  const handleCreateCredit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(credTotal);
    if (!credProvider.trim() || isNaN(num) || num <= 0) return;
    sound.playClick();
    onAddCredit({
      provider: credProvider.trim(),
      totalAmount: num,
      paidAmount: 0,
      currency: 'ARS'
    });
    setCredProvider('');
    setCredTotal('');
    setMode('none');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Users className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Deudas, Splits & Créditos
          </h3>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMode(mode === 'split' ? 'none' : 'split')}
            className="text-[10px] font-black text-cyan-300 bg-cyan-950/70 border border-cyan-700/60 px-2 py-1 rounded-xl flex items-center gap-1"
          >
            <Split className="w-3 h-3" />
            <span>Dividir gasto</span>
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === 'debt' ? 'none' : 'debt')}
            className="text-[10px] font-black text-amber-300 bg-amber-950/70 border border-amber-700/60 px-2 py-1 rounded-xl flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Deuda</span>
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === 'credit' ? 'none' : 'credit')}
            className="text-[10px] font-black text-rose-300 bg-rose-950/70 border border-rose-700/60 px-2 py-1 rounded-xl flex items-center gap-1"
          >
            <Landmark className="w-3 h-3" />
            <span>Crédito</span>
          </button>
        </div>
      </div>

      {/* Quick Summary Ribbon */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-950/70 border border-emerald-900/50 rounded-xl p-2">
          <span className="text-[9px] font-black uppercase text-slate-400 block">Me deben</span>
          <span className="font-mono text-xs font-black text-emerald-400">
            {formatMoney(openOwedToMe, displayCurrency, true)}
          </span>
        </div>
        <div className="bg-slate-950/70 border border-amber-900/50 rounded-xl p-2">
          <span className="text-[9px] font-black uppercase text-slate-400 block">Debo</span>
          <span className="font-mono text-xs font-black text-amber-300">
            {formatMoney(openIOwe, displayCurrency, true)}
          </span>
        </div>
        <div className="bg-slate-950/70 border border-rose-900/50 rounded-xl p-2">
          <span className="text-[9px] font-black uppercase text-slate-400 block">Créditos</span>
          <span className="font-mono text-xs font-black text-rose-400">
            {formatMoney(totalCreditsRemaining, displayCurrency, true)}
          </span>
        </div>
      </div>

      {/* INLINE FORMS */}
      {mode === 'split' && (
        <form
          onSubmit={handleCreateSplit}
          className="bg-slate-950/90 border border-cyan-500/40 rounded-2xl p-3 space-y-2"
        >
          <span className="text-[11px] font-black text-cyan-300 uppercase block">
            🍕 Dividir gasto compartido (estilo Tricount)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={splitDesc}
              onChange={(e) => setSplitDesc(e.target.value)}
              placeholder="Ej: 10 Pizzas / Asado"
              className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
            />
            <input
              type="number"
              required
              min="1"
              value={splitTotal}
              onChange={(e) => setSplitTotal(e.target.value)}
              placeholder="Total ARS (ej: 30000)"
              className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white outline-none"
            />
          </div>
          <input
            type="text"
            required
            value={splitPeople}
            onChange={(e) => setSplitPeople(e.target.value)}
            placeholder="Personas separadas por coma (ej: Fa, Conty, Nicky, Hui)"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeMe}
                onChange={(e) => setIncludeMe(e.target.checked)}
                className="accent-cyan-500"
              />
              <span>Incluirme en la división</span>
            </label>
            <button
              type="submit"
              className="duo-btn-cyan text-slate-950 text-[11px] font-black px-3 py-1.5 rounded-xl"
            >
              Calcular y cargar
            </button>
          </div>
        </form>
      )}

      {mode === 'debt' && (
        <form
          onSubmit={handleCreateDebt}
          className="bg-slate-950/90 border border-amber-500/40 rounded-2xl p-3 space-y-2"
        >
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setDirection('owed_to_me')}
              className={`py-1.5 rounded-xl text-[11px] font-black border ${
                direction === 'owed_to_me'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              Me deben
            </button>
            <button
              type="button"
              onClick={() => setDirection('i_owe')}
              className={`py-1.5 rounded-xl text-[11px] font-black border ${
                direction === 'i_owe'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              Yo debo
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={person}
              onChange={(e) => setPerson(e.target.value)}
              placeholder="Persona (ej: Ma, Juan)"
              className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
            />
            <div className="flex gap-1">
              <input
                type="number"
                required
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Monto"
                className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setCurrency(currency === 'ARS' ? 'USD' : 'ARS')}
                className="px-2 rounded-xl bg-slate-800 text-[10px] font-black text-cyan-300 border border-slate-700"
              >
                {currency}
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Motivo (ej: Gym, Temu, Calibre)"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
            />
            <button
              type="submit"
              className="duo-btn-amber text-slate-950 text-[11px] font-black px-3 py-1.5 rounded-xl"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      {mode === 'credit' && (
        <form
          onSubmit={handleCreateCredit}
          className="bg-slate-950/90 border border-rose-500/40 rounded-2xl p-3 space-y-2"
        >
          <span className="text-[11px] font-black text-rose-300 uppercase block">
            Nuevo Crédito / Préstamo (Ualá, MP, Banco)
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={credProvider}
              onChange={(e) => setCredProvider(e.target.value)}
              placeholder="Entidad (ej: Crédito Ualá)"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
            />
            <input
              type="number"
              required
              min="1"
              value={credTotal}
              onChange={(e) => setCredTotal(e.target.value)}
              placeholder="Saldo ARS"
              className="w-28 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-white outline-none"
            />
            <button
              type="submit"
              className="duo-btn-rose text-white text-[11px] font-black px-3 py-1.5 rounded-xl"
            >
              +
            </button>
          </div>
        </form>
      )}

      {/* CREDITS LIST (Ualá / Mercado Pago) */}
      {credits.length > 0 && (
        <div className="space-y-2">
          <span className="text-[10px] font-black uppercase text-rose-300 tracking-wider">
            Créditos Activos
          </span>
          {credits.map((c) => {
            const rem = Math.max(0, c.totalAmount - c.paidAmount);
            const pct =
              c.totalAmount > 0 ? Math.min(100, Math.round((c.paidAmount / c.totalAmount) * 100)) : 0;
            return (
              <div key={c.id} className="duo-card p-3 bg-slate-900/90 border-rose-500/35 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs sm:text-sm text-white truncate">
                      {c.provider}
                    </h4>
                    <span className="text-[11px] font-mono font-black text-rose-300">
                      Resta: {formatMoney(rem, c.currency)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {rem > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const inp = prompt(
                            `¿Cuánto abonaste a ${c.provider} (${c.currency})?`,
                            String(Math.min(rem, 50000))
                          );
                          const val = parseFloat(inp || '');
                          if (!isNaN(val) && val > 0) {
                            sound.playCoin();
                            triggerSmallPop();
                            onPayCredit(c.id, val);
                          }
                        }}
                        className="duo-btn-emerald text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-xl flex items-center gap-1"
                      >
                        <Coins className="w-3 h-3" />
                        <span>Abonar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteCredit(c.id)}
                      className="p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DEBTS / SPLITS LIST */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
          Me deben / Debo ({debts.filter((d) => !d.settled).length} abiertas)
        </span>
        {debts.length === 0 ? (
          <p className="text-xs text-slate-500 font-bold italic">Sin deudas ni splits pendientes.</p>
        ) : (
          debts.map((d) => (
            <div
              key={d.id}
              className={`duo-card px-3 py-2.5 flex items-center justify-between gap-2 ${
                d.settled ? 'opacity-55 border-emerald-500/40 bg-slate-900/50' : 'bg-slate-900/90'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!d.settled) {
                      sound.playCoin();
                      triggerSmallPop();
                    }
                    onToggleSettleDebt(d);
                  }}
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                    d.settled
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 border-2 border-slate-600 hover:border-emerald-400'
                  }`}
                  title={d.settled ? 'Saldado' : 'Marcar como saldado'}
                >
                  {d.settled && <Check className="w-4 h-4 stroke-[3]" />}
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-extrabold text-xs ${
                        d.settled ? 'line-through text-slate-500' : 'text-white'
                      }`}
                    >
                      {d.person}
                    </span>
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                        d.direction === 'owed_to_me'
                          ? 'bg-emerald-950 text-emerald-300'
                          : 'bg-rose-950 text-rose-300'
                      }`}
                    >
                      {d.direction === 'owed_to_me' ? 'Te debe' : 'Debés'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block truncate">
                    {d.description}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`font-mono text-xs font-black ${
                    d.direction === 'owed_to_me' ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {formatMoney(d.amount, d.currency)}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteDebt(d.id)}
                  className="p-1 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
