export type Currency = 'ARS' | 'USD';

export type TransactionType = 'income' | 'expense';

export type CategoryId =
  | 'comida'
  | 'transporte'
  | 'vivienda'
  | 'salud'
  | 'ocio'
  | 'educacion'
  | 'compras'
  | 'servicios'
  | 'ahorro'
  | 'sueldo'
  | 'freelance'
  | 'inversion'
  | 'otros';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  type: 'expense' | 'income' | 'both';
  color: string; // Tailwind accent color name
  hex: string;
  icon: string;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  category: CategoryId;
  date: string; // ISO YYYY-MM-DD
  note?: string;
  // Optional link if generated from a subscription, installment, or goal
  sourceType?: 'manual' | 'subscription' | 'installment' | 'goal';
  sourceId?: string;
}

export interface BudgetLimit {
  id: string;
  category: CategoryId;
  limitAmount: number;
  currency: Currency;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  currency: Currency;
  icon: string;
  color: string;
  deadline?: string; // YYYY-MM-DD
}

export interface RecurringExpense {
  id: string;
  title: string;
  amount: number;
  currency: Currency;
  category: CategoryId;
  dueDay: number; // 1 - 31
  icon: string;
  paidMonths: string[]; // ['2026-12', ...]
  active: boolean;
}

export interface InstallmentPlan {
  id: string;
  title: string;
  cardName: string; // e.g., Visa, Mastercard, Naranja X
  totalAmount: number;
  currency: Currency;
  totalInstallments: number;
  paidInstallments: number;
  startMonth: string; // 'YYYY-MM'
  category: CategoryId;
  paidMonths: string[]; // ['2026-12'] to track payment in a specific month
}

export interface DebtItem {
  id: string;
  person: string;
  description: string;
  amount: number;
  currency: Currency;
  direction: 'owed_to_me' | 'i_owe';
  settled: boolean;
  date: string;
}

export interface CreditLoan {
  id: string;
  provider: string; // e.g. Ualá, Mercado Pago
  totalAmount: number;
  paidAmount: number;
  currency: Currency;
  note?: string;
}

export interface FinanceState {
  exchangeRate: number; // ARS per 1 USD (e.g. 1200)
  displayCurrency: Currency;
  transactions: Transaction[];
  budgets: BudgetLimit[];
  goals: SavingsGoal[];
  subscriptions: RecurringExpense[];
  installments: InstallmentPlan[];
  debts?: DebtItem[];
  credits?: CreditLoan[];
}

export type ViewMode = 'mobile' | 'desktop';
export type MobileTab = 'overview' | 'movements' | 'budgets' | 'goals' | 'cards';
