import React, { useState } from 'react';
import {
  BudgetLimit,
  CreditLoan,
  Currency,
  DebtItem,
  InstallmentPlan,
  MobileTab,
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
  LayoutGrid,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Receipt,
  Gauge,
  PiggyBank,
  CreditCard,
  DollarSign
} from 'lucide-react';
import { format, parse, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { sound } from '../utils/sound';

interface MobileFinanceViewProps {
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
  onSwitchToDesktop: () => void;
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

export const MobileFinanceView: React.FC<MobileFinanceViewProps> = ({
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
  onSwitchToDesktop,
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
  const [activeTab, setActiveTab] = useState<MobileTab>('overview');

  const monthDate = parse(selectedMonthKey, 'yyyy-MM', new Date());
  const balance = monthlyIncome - monthlyExpense;
  const secondaryCurrency: Currency = displayCurrency === 'ARS' ? 'USD' : 'ARS';
  const secondaryBalance = convertAmount(balance, displayCurrency, secondaryCurrency, exchangeRate);

  const handlePrevMonth = () => {
    sound.playClick();
    onChangeMonth(format(subMonths(monthDate, 1), 'yyyy-MM'));
  };

  const handleNextMonth = () => {
    sound.playClick();
    onChangeMonth(format(addMonths(monthDate, 1), 'yyyy-MM'));
  };

  const navItems: { id: MobileTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Inicio', icon: <Wallet className="w-4 h-4" /> },
    { id: 'movements', label: 'Movs', icon: <Receipt className="w-4 h-4" /> },
    {
      id: 'budgets',
      label: 'Topes',
      icon: <Gauge className="w-4 h-4" />,
      badge: exceededBudgetsCount > 0 ? exceededBudgetsCount : undefined
    },
    { id: 'goals', label: 'Metas', icon: <PiggyBank className="w-4 h-4" /> },
    {
      id: 'cards',
      label: 'Cuotas',
      icon: <CreditCard className="w-4 h-4" />,
      badge: pendingBillsCount > 0 ? pendingBillsCount : undefined
    }
  ];

  return (
    <div className="w-full max-w-md duo-widget-container rounded-[2.25rem] border-4 border-slate-800 p-4 shadow-2xl my-auto relative z-10 flex flex-col gap-3.5 animate-fadeIn">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center font-black text-slate-950 shadow-duo-emerald text-sm">
            J$
          </div>
          <div>
            <h1 className="font-black text-sm tracking-tight flex items-center gap-1.5 leading-none">
              JARVIS{' '}
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-800">
                FINANZAS
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Currency Switcher */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onToggleCurrency();
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 border-2 border-emerald-500/40 text-xs font-black text-emerald-300 hover:border-emerald-400 active:scale-95 transition-all"
            title="Cambiar moneda de visualización (ARS / USD)"
          >
            {displayCurrency}
          </button>

          {/* Exchange Rate Pill */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            className="px-2 py-1.5 rounded-xl bg-slate-800 border-2 border-slate-700 hover:border-cyan-400 text-[10px] font-mono font-black text-slate-300 flex items-center gap-0.5 active:scale-95"
            title="Editar cotización USD y Backups"
          >
            <DollarSign className="w-3 h-3 text-emerald-400" />
            <span>{exchangeRate}</span>
          </button>

          {/* Sound */}
          <button
            type="button"
            onClick={onToggleSound}
            className="w-8 h-8 rounded-xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-slate-300"
            title={soundEnabled ? 'Silenciar' : 'Activar sonidos'}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-500" />
            )}
          </button>

          {/* Desktop View Toggle */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onSwitchToDesktop();
            }}
            className="w-8 h-8 rounded-xl bg-slate-800 border-2 border-slate-700 hidden sm:flex items-center justify-center text-teal-400 hover:border-teal-400"
            title="Cambiar a Command Center PC"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            className="w-8 h-8 rounded-xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-slate-300 hover:text-white"
            title="Configuración y Backups"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Month Switcher */}
      <div className="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-xl px-2 py-1.5 text-xs">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-extrabold capitalize text-slate-200">
          {format(monthDate, 'MMMM yyyy', { locale: es })}
        </span>
        <button
          type="button"
          onClick={handleNextMonth}
          className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Hero Balance Card (Always visible on Overview, compact otherwise) */}
      <div className="duo-card p-4 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border-emerald-500/40">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
            Balance del Mes ({displayCurrency})
          </span>
          <span className="text-[11px] font-mono font-bold text-slate-400">
            ≈ {formatMoney(secondaryBalance, secondaryCurrency)}
          </span>
        </div>

        <div
          className={`text-2xl sm:text-3xl font-black font-mono tracking-tight mt-1 ${
            balance >= 0 ? 'text-white' : 'text-rose-400'
          }`}
        >
          {formatMoney(balance, displayCurrency)}
        </div>

        {/* Income vs Expense Mini Row */}
        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="bg-slate-950/70 border border-emerald-900/50 rounded-xl p-2 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[9px] font-black uppercase text-slate-400 block leading-none">
                Ingresos
              </span>
              <span className="text-xs font-mono font-black text-emerald-300 truncate block mt-0.5">
                {formatMoney(monthlyIncome, displayCurrency, true)}
              </span>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-rose-900/50 rounded-xl p-2 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[9px] font-black uppercase text-slate-400 block leading-none">
                Gastos
              </span>
              <span className="text-xs font-mono font-black text-rose-300 truncate block mt-0.5">
                {formatMoney(monthlyExpense, displayCurrency, true)}
              </span>
            </div>
          </div>
        </div>

        {/* Quick 3D Action Buttons */}
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onAddTransaction('expense');
            }}
            className="duo-btn-rose text-white font-black py-2 rounded-xl text-xs flex items-center justify-center gap-1 active:scale-95"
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
            className="duo-btn-emerald text-slate-950 font-black py-2 rounded-xl text-xs flex items-center justify-center gap-1 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Ingreso</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="space-y-4 min-h-[260px]">
        {activeTab === 'overview' && (
          <>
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

            <TransactionList
              transactions={monthTransactions}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onEdit={onEditTransaction}
              onDelete={onDeleteTransaction}
              onAddNew={onAddTransaction}
              compact
            />
          </>
        )}

        {activeTab === 'movements' && (
          <TransactionList
            transactions={monthTransactions}
            displayCurrency={displayCurrency}
            exchangeRate={exchangeRate}
            onEdit={onEditTransaction}
            onDelete={onDeleteTransaction}
            onAddNew={onAddTransaction}
          />
        )}

        {activeTab === 'budgets' && (
          <BudgetPanel
            budgets={budgets}
            monthTransactions={monthTransactions}
            displayCurrency={displayCurrency}
            exchangeRate={exchangeRate}
            onAddBudget={onAddBudget}
            onEditBudget={onEditBudget}
            onDeleteBudget={onDeleteBudget}
          />
        )}

        {activeTab === 'goals' && (
          <GoalsPanel
            goals={goals}
            displayCurrency={displayCurrency}
            exchangeRate={exchangeRate}
            onAddGoal={onAddGoal}
            onEditGoal={onEditGoal}
            onDeleteGoal={onDeleteGoal}
            onDepositGoal={onDepositGoal}
          />
        )}

        {activeTab === 'cards' && (
          <div className="space-y-5">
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
        )}
      </div>

      {/* Bottom Duolingo-Style Tab Bar */}
      <nav className="sticky bottom-1 mt-1 bg-slate-950/95 backdrop-blur-md border-2 border-slate-800 rounded-2xl p-1.5 grid grid-cols-5 gap-1 shadow-xl">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveTab(item.id);
              }}
              className={`relative py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-black transition-all ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-duo-emerald'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && !isActive && (
                <span className="absolute top-1 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
