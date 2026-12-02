import { CategoryId, CategoryMeta } from '../types';

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  comida: {
    id: 'comida',
    label: 'Comida & Super',
    type: 'expense',
    color: 'orange',
    hex: '#fb923c',
    icon: 'utensils'
  },
  transporte: {
    id: 'transporte',
    label: 'Transporte',
    type: 'expense',
    color: 'sky',
    hex: '#38bdf8',
    icon: 'car'
  },
  vivienda: {
    id: 'vivienda',
    label: 'Vivienda & Alquiler',
    type: 'expense',
    color: 'indigo',
    hex: '#818cf8',
    icon: 'home'
  },
  salud: {
    id: 'salud',
    label: 'Salud & Gym',
    type: 'expense',
    color: 'rose',
    hex: '#fb7185',
    icon: 'heart'
  },
  ocio: {
    id: 'ocio',
    label: 'Ocio & Salidas',
    type: 'expense',
    color: 'purple',
    hex: '#c084fc',
    icon: 'gamepad'
  },
  educacion: {
    id: 'educacion',
    label: 'Educación',
    type: 'expense',
    color: 'cyan',
    hex: '#22d3ee',
    icon: 'graduation-cap'
  },
  compras: {
    id: 'compras',
    label: 'Compras & Tech',
    type: 'expense',
    color: 'pink',
    hex: '#f472b6',
    icon: 'shopping-bag'
  },
  servicios: {
    id: 'servicios',
    label: 'Servicios & Apps',
    type: 'expense',
    color: 'amber',
    hex: '#fbbf24',
    icon: 'zap'
  },
  ahorro: {
    id: 'ahorro',
    label: 'Ahorro / Metas',
    type: 'both',
    color: 'emerald',
    hex: '#34d399',
    icon: 'piggy-bank'
  },
  sueldo: {
    id: 'sueldo',
    label: 'Sueldo / Honorarios',
    type: 'income',
    color: 'emerald',
    hex: '#10b981',
    icon: 'briefcase'
  },
  freelance: {
    id: 'freelance',
    label: 'Freelance / Extra',
    type: 'income',
    color: 'teal',
    hex: '#2dd4bf',
    icon: 'laptop'
  },
  inversion: {
    id: 'inversion',
    label: 'Inversiones / Rend.',
    type: 'income',
    color: 'yellow',
    hex: '#eab308',
    icon: 'trending-up'
  },
  otros: {
    id: 'otros',
    label: 'Otros',
    type: 'both',
    color: 'slate',
    hex: '#94a3b8',
    icon: 'circle-dot'
  }
};

export const EXPENSE_CATEGORIES: CategoryMeta[] = Object.values(CATEGORIES).filter(
  (c) => c.type === 'expense' || c.type === 'both'
);

export const INCOME_CATEGORIES: CategoryMeta[] = Object.values(CATEGORIES).filter(
  (c) => c.type === 'income' || c.type === 'both'
);
