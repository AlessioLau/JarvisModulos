import { useState, useEffect, useMemo } from 'react';
import {
  BudgetLimit,
  CreditLoan,
  DebtItem,
  FinanceState,
  InstallmentPlan,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  TransactionType,
  ViewMode
} from './types';
import {
  createInitialSeedState,
  getCurrentMonthKey,
  loadFinanceState,
  saveFinanceState
} from './utils/storage';
import { convertAmount } from './utils/currency';
import { sound } from './utils/sound';
import { triggerGoalConfetti, triggerSmallPop } from './utils/confetti';
import { MobileFinanceView } from './components/MobileFinanceView';
import { DesktopFinanceDashboard } from './components/DesktopFinanceDashboard';
import { TransactionModal } from './components/TransactionModal';
import { BudgetModal } from './components/BudgetModal';
import { DepositGoalModal, GoalModal } from './components/GoalModal';
import { InstallmentModal, SubscriptionModal } from './components/RecurringAndCardModals';
import { SettingsModal } from './components/SettingsModal';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { format } from 'date-fns';

export function App() {
  const [state, setState] = useState<FinanceState>(() => loadFinanceState());
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(getCurrentMonthKey());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<ViewMode>('mobile');

  // Modals state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txDefaultType, setTxDefaultType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetLimit | null>(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [depositingGoal, setDepositingGoal] = useState<SavingsGoal | null>(null);

  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<RecurringExpense | null>(null);

  const [instModalOpen, setInstModalOpen] = useState(false);
  const [editingInst, setEditingInst] = useState<InstallmentPlan | null>(null);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Initialize user preferences
  useEffect(() => {
    const savedSound = localStorage.getItem('jarvis_finanzas_sound');
    if (savedSound !== null) {
      const enabled = savedSound === 'true';
      setSoundEnabled(enabled);
      sound.enabled = enabled;
    }

    const savedView = localStorage.getItem('jarvis_finanzas_view') as ViewMode | null;
    if (savedView === 'mobile' || savedView === 'desktop') {
      setViewMode(savedView);
    } else if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setViewMode('desktop');
    } else {
      setViewMode('mobile');
    }
  }, []);

  // Persist FinanceState whenever it changes
  const updateState = (updater: (prev: FinanceState) => FinanceState) => {
    setState((prev) => {
      const next = updater(prev);
      saveFinanceState(next);
      return next;
    });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.enabled = next;
    localStorage.setItem('jarvis_finanzas_sound', String(next));
    sound.playClick();
  };

  const toggleViewMode = () => {
    const next: ViewMode = viewMode === 'mobile' ? 'desktop' : 'mobile';
    setViewMode(next);
    localStorage.setItem('jarvis_finanzas_view', next);
  };

  const toggleCurrency = () => {
    updateState((prev) => ({
      ...prev,
      displayCurrency: prev.displayCurrency === 'ARS' ? 'USD' : 'ARS'
    }));
  };

  // Filtered transactions for the selected month
  const monthTransactions = useMemo(() => {
    return state.transactions.filter((tx) => tx.date.startsWith(selectedMonthKey));
  }, [state.transactions, selectedMonthKey]);

  const monthlyIncome = useMemo(() => {
    return monthTransactions
      .filter((t) => t.type === 'income')
      .reduce(
        (sum, t) => sum + convertAmount(t.amount, t.currency, state.displayCurrency, state.exchangeRate),
        0
      );
  }, [monthTransactions, state.displayCurrency, state.exchangeRate]);

  const monthlyExpense = useMemo(() => {
    return monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce(
        (sum, t) => sum + convertAmount(t.amount, t.currency, state.displayCurrency, state.exchangeRate),
        0
      );
  }, [monthTransactions, state.displayCurrency, state.exchangeRate]);

  // Budget status alerts
  const { exceededBudgetsCount, warningBudgetsCount } = useMemo(() => {
    let exceeded = 0;
    let warning = 0;
    for (const budget of state.budgets) {
      const spent = monthTransactions
        .filter((t) => t.type === 'expense' && t.category === budget.category)
        .reduce(
          (sum, t) => sum + convertAmount(t.amount, t.currency, budget.currency, state.exchangeRate),
          0
        );
      const pct = budget.limitAmount > 0 ? (spent / budget.limitAmount) * 100 : 0;
      if (pct >= 100) exceeded++;
      else if (pct >= 80) warning++;
    }
    return { exceededBudgetsCount: exceeded, warningBudgetsCount: warning };
  }, [state.budgets, monthTransactions, state.exchangeRate]);

  const pendingBillsCount = useMemo(() => {
    const pendingSubs = state.subscriptions.filter(
      (s) => !s.paidMonths.includes(selectedMonthKey)
    ).length;
    const pendingInst = state.installments.filter(
      (p) => p.paidInstallments < p.totalInstallments && !p.paidMonths.includes(selectedMonthKey)
    ).length;
    return pendingSubs + pendingInst;
  }, [state.subscriptions, state.installments, selectedMonthKey]);

  // --- HANDLERS ---

  const handleSaveTransaction = (txData: Omit<Transaction, 'id'>, existingId?: string) => {
    if (existingId) {
      sound.playClick();
      updateState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === existingId ? { ...t, ...txData } : t
        )
      }));
      return;
    }

    const newTx: Transaction = {
      ...txData,
      id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    };

    // Check if this expense pushes a budget over 100%
    let hitBudgetAlert = false;
    if (newTx.type === 'expense' && newTx.date.startsWith(selectedMonthKey)) {
      const budget = state.budgets.find((b) => b.category === newTx.category);
      if (budget) {
        const currentSpent = monthTransactions
          .filter((t) => t.type === 'expense' && t.category === budget.category)
          .reduce(
            (sum, t) => sum + convertAmount(t.amount, t.currency, budget.currency, state.exchangeRate),
            0
          );
        const added = convertAmount(newTx.amount, newTx.currency, budget.currency, state.exchangeRate);
        if (currentSpent + added >= budget.limitAmount) {
          hitBudgetAlert = true;
        }
      }
    }

    if (hitBudgetAlert) {
      sound.playWarning();
    } else if (newTx.type === 'income') {
      sound.playCoin();
      triggerSmallPop();
    } else {
      sound.playExpense();
    }

    updateState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions]
    }));
  };

  const handleDeleteTransaction = (id: string) => {
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id)
    }));
  };

  const handleSaveBudget = (budgetData: Omit<BudgetLimit, 'id'>, existingId?: string) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          budgets: prev.budgets.map((b) => (b.id === existingId ? { ...b, ...budgetData } : b))
        };
      }
      // Replace if same category already exists
      const existingByCat = prev.budgets.find((b) => b.category === budgetData.category);
      if (existingByCat) {
        return {
          ...prev,
          budgets: prev.budgets.map((b) =>
            b.id === existingByCat.id ? { ...b, ...budgetData } : b
          )
        };
      }
      return {
        ...prev,
        budgets: [...prev.budgets, { ...budgetData, id: `b-${Date.now()}` }]
      };
    });
  };

  const handleDeleteBudget = (id: string) => {
    updateState((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((b) => b.id !== id)
    }));
  };

  const handleSaveGoal = (goalData: Omit<SavingsGoal, 'id'>, existingId?: string) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          goals: prev.goals.map((g) => (g.id === existingId ? { ...g, ...goalData } : g))
        };
      }
      return {
        ...prev,
        goals: [...prev.goals, { ...goalData, id: `g-${Date.now()}` }]
      };
    });
  };

  const handleDeleteGoal = (id: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id)
    }));
  };

  const handleConfirmGoalDeposit = (
    goalId: string,
    amount: number,
    registerAsTransaction: boolean
  ) => {
    const targetGoal = state.goals.find((g) => g.id === goalId);
    if (!targetGoal) return;

    const nextAmount = targetGoal.currentAmount + amount;
    const justCompleted =
      targetGoal.currentAmount < targetGoal.targetAmount && nextAmount >= targetGoal.targetAmount;

    if (justCompleted) {
      sound.playGoalComplete();
      triggerGoalConfetti();
    } else {
      sound.playCoin();
      triggerSmallPop();
    }

    updateState((prev) => {
      const nextGoals = prev.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: nextAmount } : g
      );

      let nextTransactions = prev.transactions;
      if (registerAsTransaction) {
        const txDate =
          selectedMonthKey === getCurrentMonthKey()
            ? format(new Date(), 'yyyy-MM-dd')
            : `${selectedMonthKey}-15`;
        nextTransactions = [
          {
            id: `tx-goal-${Date.now()}`,
            title: `Aporte: ${targetGoal.title}`,
            amount,
            currency: targetGoal.currency,
            type: 'expense',
            category: 'ahorro',
            date: txDate,
            sourceType: 'goal',
            sourceId: goalId
          },
          ...prev.transactions
        ];
      }

      return {
        ...prev,
        goals: nextGoals,
        transactions: nextTransactions
      };
    });
  };

  const handleSaveSubscription = (
    subData: Omit<RecurringExpense, 'id' | 'paidMonths' | 'active'>,
    existingId?: string
  ) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          subscriptions: prev.subscriptions.map((s) =>
            s.id === existingId ? { ...s, ...subData } : s
          )
        };
      }
      return {
        ...prev,
        subscriptions: [
          ...prev.subscriptions,
          { ...subData, id: `sub-${Date.now()}`, paidMonths: [], active: true }
        ]
      };
    });
  };

  const handleDeleteSubscription = (id: string) => {
    updateState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.filter((s) => s.id !== id)
    }));
  };

  const handleTogglePaidSub = (sub: RecurringExpense) => {
    const isAlreadyPaid = sub.paidMonths.includes(selectedMonthKey);
    if (isAlreadyPaid) {
      sound.playClick();
      updateState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === sub.id
            ? { ...s, paidMonths: s.paidMonths.filter((m) => m !== selectedMonthKey) }
            : s
        ),
        transactions: prev.transactions.filter(
          (t) =>
            !(
              t.sourceType === 'subscription' &&
              t.sourceId === sub.id &&
              t.date.startsWith(selectedMonthKey)
            )
        )
      }));
    } else {
      sound.playCoin();
      triggerSmallPop();
      const dayPadded = String(Math.min(28, sub.dueDay)).padStart(2, '0');
      const txDate = `${selectedMonthKey}-${dayPadded}`;

      updateState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === sub.id ? { ...s, paidMonths: [...s.paidMonths, selectedMonthKey] } : s
        ),
        transactions: [
          {
            id: `tx-sub-${Date.now()}`,
            title: `${sub.title} (Fijo)`,
            amount: sub.amount,
            currency: sub.currency,
            type: 'expense',
            category: sub.category,
            date: txDate,
            sourceType: 'subscription',
            sourceId: sub.id
          },
          ...prev.transactions
        ]
      }));
    }
  };

  const handleSaveInstallment = (
    planData: Omit<InstallmentPlan, 'id' | 'paidMonths'>,
    existingId?: string
  ) => {
    updateState((prev) => {
      if (existingId) {
        return {
          ...prev,
          installments: prev.installments.map((p) =>
            p.id === existingId ? { ...p, ...planData } : p
          )
        };
      }
      return {
        ...prev,
        installments: [
          ...prev.installments,
          { ...planData, id: `inst-${Date.now()}`, paidMonths: [] }
        ]
      };
    });
  };

  const handleDeleteInstallment = (id: string) => {
    updateState((prev) => ({
      ...prev,
      installments: prev.installments.filter((p) => p.id !== id)
    }));
  };

  const handlePayInstallment = (plan: InstallmentPlan) => {
    if (plan.paidInstallments >= plan.totalInstallments) return;

    const alreadyPaidThisMonth = plan.paidMonths.includes(selectedMonthKey);
    if (alreadyPaidThisMonth) {
      sound.playClick();
      return;
    }

    const nextPaid = plan.paidInstallments + 1;
    const isNowFinished = nextPaid >= plan.totalInstallments;
    const perMonth = Number((plan.totalAmount / plan.totalInstallments).toFixed(2));

    if (isNowFinished) {
      sound.playGoalComplete();
      triggerGoalConfetti();
    } else {
      sound.playCoin();
      triggerSmallPop();
    }

    const txDate =
      selectedMonthKey === getCurrentMonthKey()
        ? format(new Date(), 'yyyy-MM-dd')
        : `${selectedMonthKey}-10`;

    updateState((prev) => ({
      ...prev,
      installments: prev.installments.map((p) =>
        p.id === plan.id
          ? {
              ...p,
              paidInstallments: nextPaid,
              paidMonths: [...p.paidMonths, selectedMonthKey]
            }
          : p
      ),
      transactions: [
        {
          id: `tx-inst-${Date.now()}`,
          title: `${plan.title} (Cuota ${nextPaid}/${plan.totalInstallments} • ${plan.cardName})`,
          amount: perMonth,
          currency: plan.currency,
          type: 'expense',
          category: plan.category,
          date: txDate,
          sourceType: 'installment',
          sourceId: plan.id
        },
        ...prev.transactions
      ]
    }));
  };

  const handleAddDebts = (items: Omit<DebtItem, 'id'>[]) => {
    const newItems: DebtItem[] = items.map((item, idx) => ({
      ...item,
      id: `debt-${Date.now()}-${idx}`
    }));
    updateState((prev) => ({
      ...prev,
      debts: [...newItems, ...(prev.debts || [])]
    }));
  };

  const handleToggleSettleDebt = (debt: DebtItem) => {
    updateState((prev) => ({
      ...prev,
      debts: (prev.debts || []).map((d) =>
        d.id === debt.id ? { ...d, settled: !d.settled } : d
      )
    }));
  };

  const handleDeleteDebt = (id: string) => {
    updateState((prev) => ({
      ...prev,
      debts: (prev.debts || []).filter((d) => d.id !== id)
    }));
  };

  const handleAddCredit = (credit: Omit<CreditLoan, 'id'>) => {
    updateState((prev) => ({
      ...prev,
      credits: [{ ...credit, id: `cred-${Date.now()}` }, ...(prev.credits || [])]
    }));
  };

  const handlePayCredit = (creditId: string, amount: number) => {
    const target = (state.credits || []).find((c) => c.id === creditId);
    if (!target) return;

    updateState((prev) => ({
      ...prev,
      credits: (prev.credits || []).map((c) =>
        c.id === creditId
          ? { ...c, paidAmount: Math.min(c.totalAmount, c.paidAmount + amount) }
          : c
      ),
      transactions: [
        {
          id: `tx-cred-${Date.now()}`,
          title: `Pago ${target.provider}`,
          amount,
          currency: target.currency,
          type: 'expense',
          category: 'otros',
          date: format(new Date(), 'yyyy-MM-dd'),
          sourceType: 'manual'
        },
        ...prev.transactions
      ]
    }));
  };

  const handleDeleteCredit = (id: string) => {
    updateState((prev) => ({
      ...prev,
      credits: (prev.credits || []).filter((c) => c.id !== id)
    }));
  };

  const sharedProps = {
    selectedMonthKey,
    onChangeMonth: setSelectedMonthKey,
    displayCurrency: state.displayCurrency,
    onToggleCurrency: toggleCurrency,
    exchangeRate: state.exchangeRate,
    monthlyIncome,
    monthlyExpense,
    monthTransactions,
    budgets: state.budgets,
    goals: state.goals,
    subscriptions: state.subscriptions,
    installments: state.installments,
    debts: state.debts || [],
    credits: state.credits || [],
    exceededBudgetsCount,
    warningBudgetsCount,
    pendingBillsCount,
    soundEnabled,
    onToggleSound: toggleSound,
    onOpenSettings: () => setSettingsModalOpen(true),
    onAddTransaction: (type: TransactionType = 'expense') => {
      setEditingTx(null);
      setTxDefaultType(type);
      setTxModalOpen(true);
    },
    onEditTransaction: (tx: Transaction) => {
      setEditingTx(tx);
      setTxModalOpen(true);
    },
    onDeleteTransaction: handleDeleteTransaction,
    onAddBudget: () => {
      setEditingBudget(null);
      setBudgetModalOpen(true);
    },
    onEditBudget: (b: BudgetLimit) => {
      setEditingBudget(b);
      setBudgetModalOpen(true);
    },
    onDeleteBudget: handleDeleteBudget,
    onAddGoal: () => {
      setEditingGoal(null);
      setGoalModalOpen(true);
    },
    onEditGoal: (g: SavingsGoal) => {
      setEditingGoal(g);
      setGoalModalOpen(true);
    },
    onDeleteGoal: handleDeleteGoal,
    onDepositGoal: (g: SavingsGoal) => setDepositingGoal(g),
    onAddSubscription: () => {
      setEditingSub(null);
      setSubModalOpen(true);
    },
    onEditSubscription: (s: RecurringExpense) => {
      setEditingSub(s);
      setSubModalOpen(true);
    },
    onDeleteSubscription: handleDeleteSubscription,
    onTogglePaidSub: handleTogglePaidSub,
    onAddInstallment: () => {
      setEditingInst(null);
      setInstModalOpen(true);
    },
    onEditInstallment: (p: InstallmentPlan) => {
      setEditingInst(p);
      setInstModalOpen(true);
    },
    onDeleteInstallment: handleDeleteInstallment,
    onPayInstallment: handlePayInstallment,
    onAddDebts: handleAddDebts,
    onToggleSettleDebt: handleToggleSettleDebt,
    onDeleteDebt: handleDeleteDebt,
    onAddCredit: handleAddCredit,
    onPayCredit: handlePayCredit,
    onDeleteCredit: handleDeleteCredit
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 font-sans selection:bg-emerald-500 selection:text-white">
      {/* Ambient Neon Orbs */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-10 right-1/4 w-80 h-80 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      {viewMode === 'desktop' ? (
        <DesktopFinanceDashboard {...sharedProps} onSwitchToMobile={toggleViewMode} />
      ) : (
        <MobileFinanceView {...sharedProps} onSwitchToDesktop={toggleViewMode} />
      )}

      {/* PWA Mobile Install Banner */}
      <PwaInstallBanner />

      {/* Modals */}
      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        initialTx={editingTx}
        defaultType={txDefaultType}
        defaultCurrency={state.displayCurrency}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        onClose={() => {
          setBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        onSave={handleSaveBudget}
        initialBudget={editingBudget}
      />

      <GoalModal
        isOpen={goalModalOpen}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={handleSaveGoal}
        initialGoal={editingGoal}
      />

      <DepositGoalModal
        goal={depositingGoal}
        onClose={() => setDepositingGoal(null)}
        onConfirmDeposit={handleConfirmGoalDeposit}
      />

      <SubscriptionModal
        isOpen={subModalOpen}
        onClose={() => {
          setSubModalOpen(false);
          setEditingSub(null);
        }}
        onSave={handleSaveSubscription}
        initialSub={editingSub}
      />

      <InstallmentModal
        isOpen={instModalOpen}
        onClose={() => {
          setInstModalOpen(false);
          setEditingInst(null);
        }}
        onSave={handleSaveInstallment}
        initialPlan={editingInst}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        state={state}
        onUpdateExchangeRate={(rate) =>
          updateState((prev) => ({
            ...prev,
            exchangeRate: rate
          }))
        }
        onImportState={(imported) => {
          setState(imported);
          saveFinanceState(imported);
        }}
        onResetDemo={() => {
          const demo = createInitialSeedState();
          setState(demo);
          saveFinanceState(demo);
        }}
        onClearAll={() => {
          const empty: FinanceState = {
            exchangeRate: state.exchangeRate,
            displayCurrency: state.displayCurrency,
            transactions: [],
            budgets: [],
            goals: [],
            subscriptions: [],
            installments: []
          };
          setState(empty);
          saveFinanceState(empty);
        }}
      />
    </div>
  );
}

export default App;
