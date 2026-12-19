import { DayOfWeekKey, HealthState, MealSlot, ShoppingCategory } from './types';

export const HEALTH_STORAGE_KEY = 'jarvis_salud_state_v1';

export const DAYS_OF_WEEK: { key: DayOfWeekKey; label: string; short: string }[] = [
  { key: 'lun', label: 'Lunes', short: 'Lun' },
  { key: 'mar', label: 'Martes', short: 'Mar' },
  { key: 'mie', label: 'Miércoles', short: 'Mié' },
  { key: 'jue', label: 'Jueves', short: 'Jue' },
  { key: 'vie', label: 'Viernes', short: 'Vie' },
  { key: 'sab', label: 'Sábado', short: 'Sáb' },
  { key: 'dom', label: 'Domingo', short: 'Dom' }
];

export const MEAL_SLOTS: { key: MealSlot; label: string; emoji: string }[] = [
  { key: 'desayuno', label: 'Desayuno', emoji: '☕' },
  { key: 'almuerzo', label: 'Almuerzo', emoji: '🍽️' },
  { key: 'merienda', label: 'Merienda', emoji: '🧉' },
  { key: 'cena', label: 'Cena', emoji: '🌙' }
];

export const SHOPPING_CATEGORIES: { id: ShoppingCategory; label: string; badgeClass: string }[] = [
  { id: 'verdu_carne', label: 'Carnicería & Verdu', badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60' },
  { id: 'super', label: 'Súper & Lácteos', badgeClass: 'bg-sky-950 text-sky-300 border-sky-700/60' },
  { id: 'casa', label: 'Casa & Limpieza', badgeClass: 'bg-indigo-950 text-indigo-300 border-indigo-700/60' },
  { id: 'farmacia', label: 'Farmacia & Salud', badgeClass: 'bg-rose-950 text-rose-300 border-rose-700/60' },
  { id: 'insumos_3d', label: 'Insumos 3D', badgeClass: 'bg-orange-950 text-orange-300 border-orange-700/60' }
];

export const createInitialHealthState = (): HealthState => ({
  meals: {
    lun: { desayuno: '', almuerzo: '', merienda: '', cena: '' },
    mar: { desayuno: '', almuerzo: '', merienda: '', cena: '' },
    mie: { desayuno: '', almuerzo: '', merienda: '', cena: '' },
    jue: { desayuno: '', almuerzo: '', merienda: '', cena: '' },
    vie: { desayuno: '', almuerzo: '', merienda: '', cena: '' },
    sab: { desayuno: '', almuerzo: '', merienda: '', cena: '' },
    dom: { desayuno: '', almuerzo: '', merienda: '', cena: '' }
  },
  favoriteMeals: [],
  shoppingList: [],
  medications: [],
  appointments: []
});

export const loadHealthState = (): HealthState => {
  try {
    const raw = localStorage.getItem(HEALTH_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialHealthState();
      saveHealthState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<HealthState>;
    const fallback = createInitialHealthState();
    return {
      meals: parsed.meals || fallback.meals,
      favoriteMeals: Array.isArray(parsed.favoriteMeals) ? parsed.favoriteMeals : fallback.favoriteMeals,
      shoppingList: Array.isArray(parsed.shoppingList) ? parsed.shoppingList : fallback.shoppingList,
      medications: Array.isArray(parsed.medications) ? parsed.medications : fallback.medications,
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : fallback.appointments
    };
  } catch {
    return createInitialHealthState();
  }
};

export const saveHealthState = (state: HealthState) => {
  try {
    localStorage.setItem(HEALTH_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving health state', e);
  }
};

/**
 * Helper to append an item directly to the Shopping List from other Jarvis modules (e.g. 3D Filament Stock!)
 */
export const pushItemToShoppingList = (
  name: string,
  category: ShoppingCategory = 'super',
  quantity?: string
) => {
  const state = loadHealthState();
  const exists = state.shoppingList.some(
    (i) => !i.checked && i.name.trim().toLowerCase() === name.trim().toLowerCase()
  );
  if (exists) return;
  saveHealthState({
    ...state,
    shoppingList: [
      {
        id: `sh-${Date.now()}`,
        name: name.trim(),
        quantity,
        category,
        checked: false
      },
      ...state.shoppingList
    ]
  });
};
