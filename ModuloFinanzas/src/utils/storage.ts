import { FinanceState } from '../types';
import { format } from 'date-fns';

const STORAGE_KEY = 'jarvis_finanzas_state_v1';

export const getCurrentMonthKey = (): string => {
  return format(new Date(), 'yyyy-MM');
};

export const createInitialSeedState = (): FinanceState => ({
  exchangeRate: 1200,
  displayCurrency: 'ARS',
  transactions: [],
  budgets: [],
  goals: [],
  subscriptions: [],
  installments: [],
  debts: [],
  credits: []
});

export const loadFinanceState = (): FinanceState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      saveFinanceState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    const seed = createInitialSeedState();
    return {
      exchangeRate: typeof parsed.exchangeRate === 'number' && parsed.exchangeRate > 0 ? parsed.exchangeRate : 1200,
      displayCurrency: parsed.displayCurrency === 'USD' ? 'USD' : 'ARS',
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      installments: Array.isArray(parsed.installments) ? parsed.installments : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : seed.debts,
      credits: Array.isArray(parsed.credits) ? parsed.credits : seed.credits
    };
  } catch (e) {
    console.error('Error loading finance state', e);
    return createInitialSeedState();
  }
};

export const saveFinanceState = (state: FinanceState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving finance state', e);
  }
};
