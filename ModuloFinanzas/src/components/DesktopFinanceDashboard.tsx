import React from 'react';
import {
  BudgetLimit,
  CreditLoan,
  Currency,
  DebtItem,
  InstallmentPlan,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  TransactionType
} from '../types';
import { DebtsAndCreditsPanel } from './DebtsAndCreditsPanel';
import { convertAmount, formatMoney } from '../utils/currency';
import { JarvisFinanceMascot } from './JarvisFinanceMascot';
import { CategoryBreakdownChart } from './CategoryBreakdownChart';
import { TransactionList } from './TransactionList';
import { BudgetPanel } from './BudgetPanel';
import { GoalsPanel } from './GoalsPanel';
import { SubscriptionsPanel } from './SubscriptionsPanel';
import { InstallmentsPanel } from './InstallmentsPanel';
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Settings,
  Smartphone,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  PiggyBank,
  DollarSign,
  CheckCircle2,
  CreditCard
} from 'lucide-react';
import { format, parse, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { sound } from '../utils/sound';

interface DesktopFinanceDashboardProps {
  selectedMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  displayCurrency: Currency;
  onToggleCurrency: () => void;
  exchangeRate: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthTransactions: Transaction[];
  budgets: BudgetLimit[];
  goals: SavingsGoal[];
  subscriptions: RecurringExpense[];
  installments: InstallmentPlan[];
  debts: DebtItem[];
  credits: CreditLoan[];
  exceededBudgetsCount: number;
  warningBudgetsCount: number;
  pendingBillsCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSwitchToMobile: () => void;
  onOpenSettings: () => void;
  onAddTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onAddBudget: () => void;
  onEditBudget: (b: BudgetLimit) => void;
  onDeleteBudget: (id: string) => void;
  onAddGoal: () => void;
  onEditGoal: (g: SavingsGoal) => void;
  onDeleteGoal: (id: string) => void;
  onDepositGoal: (g: SavingsGoal) => void;
  onAddSubscription: () => void;
  onEditSubscription: (s: RecurringExpense) => void;
  onDeleteSubscription: (id: string) => void;
  onTogglePaidSub: (s: RecurringExpense) => void;
  onAddInstallment: () => void;
  onEditInstallment: (p: InstallmentPlan) => void;
  onDeleteInstallment: (id: string) => void;
  onPayInstallment: (p: InstallmentPlan) => void;
  onAddDebts: (items: Omit<DebtItem, 'id'>[]) => void;
  onToggleSettleDebt: (d: DebtItem) => void;
  onDeleteDebt: (id: string) => void;
  onAddCredit: (c: Omit<CreditLoan, 'id'>) => void;
  onPayCredit: (id: string, amount: number) => void;
  onDeleteCredit: (id: string) => void;
}

export const DesktopFinanceDashboard: React.FC<DesktopFinanceDashboardProps> = ({
  selectedMonthKey,
  onChangeMonth,
  displayCurrency,
  onToggleCurrency,
  exchangeRate,
  monthlyIncome,
  monthlyExpense,
  monthTransactions,
  budgets,
  goals,
  subscriptions,
  installments,
  debts,
  credits,
  exceededBudgetsCount,
  warningBudgetsCount,
  pendingBillsCount,
  soundEnabled,
  onToggleSound,
  onSwitchToMobile,
  onOpenSettings,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onAddBudget,
  onEditBudget,
  onDeleteBudget,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onDepositGoal,
  onAddSubscription,
  onEditSubscription,
  onDeleteSubscription,
  onTogglePaidSub,
  onAddInstallment,
  onEditInstallment,
  onDeleteInstallment,
  onPayInstallment,
  onAddDebts,
  onToggleSettleDebt,
  onDeleteDebt,
  onAddCredit,
  onPayCredit,
  onDeleteCredit
}) => {
  const monthDate = parse(selectedMonthKey, 'yyyy-MM', new Date());
  const balance = monthlyIncome - monthlyExpense;
  const secondaryCurrency: Currency = displayCurrency === 'ARS' ? 'USD' : 'ARS';
  const secondaryBalance = convertAmount(balance, displayCurrency, secondaryCurrency, exchangeRate);

  const savingsTotal = goals.reduce(
    (sum, g) => sum + convertAmount(g.currentAmount, g.currency, displayCurrency, exchangeRate),
    0
  );

  const monthlyCommitments =
    subscriptions.reduce(
      (sum, s) => sum + convertAmount(s.amount, s.currency, displayCurrency, exchangeRate),
      0
    ) +
    installments
      .filter((p) => p.paidInstallments < p.totalInstallments)
      .reduce(
        (sum, p) =>
          sum +
          convertAmount(
            p.totalAmount / p.totalInstallments,
            p.currency,
            displayCurrency,
            exchangeRate
          ),
        0
      );

  const expenseRatio =
    monthlyIncome > 0 ? Math.min(100, Math.round((monthlyExpense / monthlyIncome) * 100)) : 0;

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-5 px-4 py-4 animate-fadeIn">
      {/* Top PC Command Bar */}
      <header className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-4 backdrop-blur-md">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500 flex items-center justify-center font-black text-slate-950 shadow-duo-emerald text-base">
            J$
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-black text-lg tracking-tight text-white leading-none">
                JARVIS FINANZAS
              </h1>
              <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-950/90 px-2 py-0.5 rounded-full border border-emerald-800">
                COMMAND CENTER PC
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Control integral ARS/USD, presupuestos, metas, fijos y cuotas
            </p>
          </div>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2 bg-slate-950/80 border-2 border-slate-800 rounded-2xl px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onChangeMonth(format(subMonths(monthDate, 1), 'yyyy-MM'));
            }}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-black text-xs capitalize text-slate-100 min-w-[125px] text-center">
            {format(monthDate, 'MMMM yyyy', { locale: es })}
          </span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onChangeMonth(format(addMonths(monthDate, 1), 'yyyy-MM'));
            }}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Currency Switcher */}
          <div className="flex bg-slate-950 p-1 rounded-2xl border-2 border-slate-800">
            {(['ARS', 'USD'] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => {
                  if (displayCurrency !== curr) {
                    sound.playClick();
                    onToggleCurrency();
                  }
                }}
                className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${
                  displayCurrency === curr
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {curr}
              </button>
            ))}
          </div>

          {/* Exchange Rate Pill */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            className="px-3 py-2 rounded-2xl bg-slate-800 border-2 border-slate-700 hover:border-emerald-400 text-xs font-mono font-black text-emerald-300 flex items-center gap-1 active:scale-95"
            title="Editar cotización USD y respaldos JSON"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>1 USD = ${exchangeRate}</span>
          </button>

          {/* Sound */}
          <button
            type="button"
            onClick={onToggleSound}
            className="w-10 h-10 rounded-2xl bg-slate-800 border-2 border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-300"
            title={soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-cyan-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {/* Settings / Backup */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            className="w-10 h-10 rounded-2xl bg-slate-800 border-2 border-slate-700 hover:border-cyan-400 flex items-center justify-center text-slate-300 hover:text-white"
            title="Cotización y Exportar/Importar JSON"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Switch to Mobile Widget */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onSwitchToMobile();
            }}
            className="px-3 py-2 rounded-2xl bg-slate-800 border-2 border-slate-700 hover:border-teal-400 text-slate-300 hover:text-teal-300 flex items-center gap-1.5 text-xs font-bold active:scale-95"
          >
            <Smartphone className="w-4 h-4 text-teal-400" />
            <span>Vista Celu</span>
          </button>

          {/* Quick + Gasto / + Ingreso */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onAddTransaction('expense');
            }}
            className="duo-btn-rose text-white font-black px-3.5 py-2 rounded-2xl text-xs flex items-center gap-1 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Gasto</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onAddTransaction('income');
            }}
            className="duo-btn-emerald text-slate-950 font-black px-3.5 py-2 rounded-2xl text-xs flex items-center gap-1 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Ingreso</span>
          </button>
        </div>
      </header>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Balance */}
        <div className="duo-card p-4 bg-gradient-to-br from-slate-900 to-emerald-950/35 border-emerald-500/40">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-black uppercase">Balance del Mes</span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <div
            className={`text-2xl font-black font-mono ${
              balance >= 0 ? 'text-white' : 'text-rose-400'
            }`}
          >
            {formatMoney(balance, displayCurrency)}
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-400">
            ≈ {formatMoney(secondaryBalance, secondaryCurrency)}
          </span>
        </div>

        {/* KPI 2: Ingresos */}
        <div className="duo-card p-4 bg-slate-900/90 border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-black uppercase">Ingresos ({displayCurrency})</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-400">
            {formatMoney(monthlyIncome, displayCurrency)}
          </div>
          <span className="text-[11px] font-bold text-slate-500">
            {monthTransactions.filter((t) => t.type === 'income').length} ingresos este mes
          </span>
        </div>

        {/* KPI 3: Gastos */}
        <div className="duo-card p-4 bg-slate-900/90 border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-black uppercase">Gastos ({displayCurrency})</span>
            <ArrowUpRight className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-400">
            {formatMoney(monthlyExpense, displayCurrency)}
          </div>
          <span className="text-[11px] font-bold text-slate-500">
            {monthlyIncome > 0 ? `${expenseRatio}% de tus ingresos` : 'Sin ingresos cargados'}
          </span>
        </div>

        {/* KPI 4: Ahorros + Compromisos */}
        <div className="duo-card p-4 bg-slate-900/90 border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-black uppercase">Ahorro en Metas</span>
            <PiggyBank className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black font-mono text-cyan-300">
            {formatMoney(savingsTotal, displayCurrency)}
          </div>
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
            <CreditCard className="w-3 h-3 text-pink-400" />
            Fijos + Cuotas: {formatMoney(monthlyCommitments, displayCurrency, true)}/mes
          </span>
        </div>
      </div>

      {/* 3-COLUMN COMMAND CENTER GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUMNA 1 (4 cols): ASISTENTE IA, DONUT DE GASTOS & PRESUPUESTOS */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <JarvisFinanceMascot
            monthlyIncome={monthlyIncome}
            monthlyExpense={monthlyExpense}
            displayCurrency={displayCurrency}
            exceededBudgetsCount={exceededBudgetsCount}
            warningBudgetsCount={warningBudgetsCount}
            pendingBillsCount={pendingBillsCount}
          />

          <CategoryBreakdownChart
            transactions={monthTransactions}
            displayCurrency={displayCurrency}
            exchangeRate={exchangeRate}
          />

          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4">
            <BudgetPanel
              budgets={budgets}
              monthTransactions={monthTransactions}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onAddBudget={onAddBudget}
              onEditBudget={onEditBudget}
              onDeleteBudget={onDeleteBudget}
            />
          </div>
        </div>

        {/* COLUMNA 2 (4 cols): MOVIMIENTOS DIARIOS + DEUDAS/SPLITS/CRÉDITOS */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4">
            <TransactionList
              transactions={monthTransactions}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onEdit={onEditTransaction}
              onDelete={onDeleteTransaction}
              onAddNew={onAddTransaction}
            />
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4">
            <DebtsAndCreditsPanel
              debts={debts}
              credits={credits}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onAddDebts={onAddDebts}
              onToggleSettleDebt={onToggleSettleDebt}
              onDeleteDebt={onDeleteDebt}
              onAddCredit={onAddCredit}
              onPayCredit={onPayCredit}
              onDeleteCredit={onDeleteCredit}
            />
          </div>
        </div>

        {/* COLUMNA 3 (4 cols): METAS, GASTOS FIJOS & CUOTAS DE TARJETA */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4">
            <GoalsPanel
              goals={goals}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onAddGoal={onAddGoal}
              onEditGoal={onEditGoal}
              onDeleteGoal={onDeleteGoal}
              onDepositGoal={onDepositGoal}
            />
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4">
            <SubscriptionsPanel
              subscriptions={subscriptions}
              selectedMonthKey={selectedMonthKey}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onAddSubscription={onAddSubscription}
              onEditSubscription={onEditSubscription}
              onDeleteSubscription={onDeleteSubscription}
              onTogglePaidMonth={onTogglePaidSub}
            />
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4">
            <InstallmentsPanel
              installments={installments}
              selectedMonthKey={selectedMonthKey}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onAddInstallment={onAddInstallment}
              onEditInstallment={onEditInstallment}
              onDeleteInstallment={onDeleteInstallment}
              onPayInstallment={onPayInstallment}
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-2 text-center text-xs text-slate-500 font-bold flex items-center justify-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        <span>Jarvis Finance Engine • Local-first con Backup JSON y soporte PWA</span>
      </footer>
    </div>
  );
};
