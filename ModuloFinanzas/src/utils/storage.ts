import { FinanceState } from '../types';
import { format, subDays } from 'date-fns';

const STORAGE_KEY = 'jarvis_finanzas_state_v1';

export const getCurrentMonthKey = (): string => {
  return format(new Date(), 'yyyy-MM');
};

export const createInitialSeedState = (): FinanceState => {
  const today = new Date();
  const currentMonth = format(today, 'yyyy-MM');
  const d0 = format(today, 'yyyy-MM-dd');
  const d1 = format(subDays(today, 1), 'yyyy-MM-dd');
  const d2 = format(subDays(today, 2), 'yyyy-MM-dd');
  const d4 = format(subDays(today, 4), 'yyyy-MM-dd');

  return {
    exchangeRate: 1200,
    displayCurrency: 'ARS',
    transactions: [
      {
        id: 'tx-1',
        title: 'Sueldo Mensual',
        amount: 1450000,
        currency: 'ARS',
        type: 'income',
        category: 'sueldo',
        date: d4,
        note: 'Acreditación principal',
        sourceType: 'manual'
      },
      {
        id: 'tx-2',
        title: 'Proyecto Freelance Web',
        amount: 220,
        currency: 'USD',
        type: 'income',
        category: 'freelance',
        date: d2,
        note: 'Pago cliente exterior',
        sourceType: 'manual'
      },
      {
        id: 'tx-3',
        title: 'Supermercado Semanal',
        amount: 78500,
        currency: 'ARS',
        type: 'expense',
        category: 'comida',
        date: d1,
        note: 'Compra semanal',
        sourceType: 'manual'
      },
      {
        id: 'tx-4',
        title: 'Carga SUBE / Combustible',
        amount: 24000,
        currency: 'ARS',
        type: 'expense',
        category: 'transporte',
        date: d1,
        sourceType: 'manual'
      },
      {
        id: 'tx-5',
        title: 'Café & Almuerzo',
        amount: 14500,
        currency: 'ARS',
        type: 'expense',
        category: 'comida',
        date: d0,
        sourceType: 'manual'
      },
      {
        id: 'tx-6',
        title: 'Steam / Salida finde',
        amount: 18,
        currency: 'USD',
        type: 'expense',
        category: 'ocio',
        date: d0,
        sourceType: 'manual'
      }
    ],
    budgets: [
      {
        id: 'b-1',
        category: 'comida',
        limitAmount: 250000,
        currency: 'ARS'
      },
      {
        id: 'b-2',
        category: 'ocio',
        limitAmount: 90000,
        currency: 'ARS'
      },
      {
        id: 'b-3',
        category: 'transporte',
        limitAmount: 70000,
        currency: 'ARS'
      },
      {
        id: 'b-4',
        category: 'compras',
        limitAmount: 150,
        currency: 'USD'
      }
    ],
    goals: [
      {
        id: 'g-1',
        title: 'Fondo de Emergencia',
        targetAmount: 2000,
        currentAmount: 850,
        currency: 'USD',
        icon: 'shield',
        color: 'emerald',
        deadline: '2027-06-01'
      },
      {
        id: 'g-2',
        title: 'Upgrade PC / Monitor',
        targetAmount: 650,
        currentAmount: 420,
        currency: 'USD',
        icon: 'laptop',
        color: 'cyan',
        deadline: '2027-03-01'
      },
      {
        id: 'g-3',
        title: 'Viaje / Vacaciones',
        targetAmount: 1500000,
        currentAmount: 550000,
        currency: 'ARS',
        icon: 'plane',
        color: 'purple'
      }
    ],
    subscriptions: [
      {
        id: 'sub-1',
        title: 'Alquiler / Expensas',
        amount: 420000,
        currency: 'ARS',
        category: 'vivienda',
        dueDay: 5,
        icon: 'home',
        paidMonths: [currentMonth],
        active: true
      },
      {
        id: 'sub-2',
        title: 'Cuota Gimnasio',
        amount: 38000,
        currency: 'ARS',
        category: 'salud',
        dueDay: 10,
        icon: 'dumbbell',
        paidMonths: [],
        active: true
      },
      {
        id: 'sub-3',
        title: 'Internet Fibra + Celular',
        amount: 46000,
        currency: 'ARS',
        category: 'servicios',
        dueDay: 12,
        icon: 'wifi',
        paidMonths: [],
        active: true
      },
      {
        id: 'sub-4',
        title: 'Spotify + Streaming',
        amount: 14,
        currency: 'USD',
        category: 'servicios',
        dueDay: 18,
        icon: 'tv',
        paidMonths: [],
        active: true
      }
    ],
    installments: [
      {
        id: 'inst-1',
        title: 'Auriculares / Teclado Mecánico',
        cardName: 'Visa Crédito',
        totalAmount: 180000,
        currency: 'ARS',
        totalInstallments: 6,
        paidInstallments: 2,
        startMonth: currentMonth,
        category: 'compras',
        paidMonths: []
      },
      {
        id: 'inst-2',
        title: 'Zapatillas Running',
        cardName: 'Mastercard',
        totalAmount: 150000,
        currency: 'ARS',
        totalInstallments: 3,
        paidInstallments: 1,
        startMonth: currentMonth,
        category: 'salud',
        paidMonths: []
      }
    ],
    debts: [
      {
        id: 'debt-1',
        person: 'Juan',
        description: 'Préstamo personal',
        amount: 10000,
        currency: 'ARS',
        direction: 'owed_to_me',
        settled: false,
        date: d4
      },
      {
        id: 'debt-2',
        person: 'Ma',
        description: 'Gym + Temu',
        amount: 60000,
        currency: 'ARS',
        direction: 'owed_to_me',
        settled: false,
        date: d2
      }
    ],
    credits: [
      {
        id: 'cred-1',
        provider: 'Crédito Ualá',
        totalAmount: 278000,
        paidAmount: 0,
        currency: 'ARS',
        note: 'Saldo crédito activo'
      },
      {
        id: 'cred-2',
        provider: 'Crédito Mercado Pago',
        totalAmount: 234000,
        paidAmount: 0,
        currency: 'ARS',
        note: 'Saldo crédito activo'
      }
    ]
  };
};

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
