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
    lun: {
      desayuno: 'Huevos revueltos + mate cocido',
      almuerzo: 'Carne molida de pollo con arroz',
      merienda: 'Mate + tostadas con queso',
      cena: 'Omelette jamón, queso y ensalada'
    },
    mar: {
      desayuno: 'Huevos + café con leche',
      almuerzo: 'Pechuga a la plancha con puré',
      merienda: 'Yogur con frutas / frutos secos',
      cena: 'Tarta de verdura o pollo'
    },
    mie: {
      desayuno: 'Huevos con carne molida de pollo',
      almuerzo: 'Bife con ensalada mixta',
      merienda: 'Mate + fruta',
      cena: 'Fideos con bolognesa liviana'
    },
    jue: {
      desayuno: 'Tostadas con huevo y queso',
      almuerzo: 'Pollo al horno con papas',
      merienda: 'Mate cocido + galletas de arroz',
      cena: 'Revuelto de zapallito con huevo'
    },
    vie: {
      desayuno: 'Huevos revueltos + mate',
      almuerzo: 'Milanesas al horno con ensalada',
      merienda: 'Licuado / fruta',
      cena: 'Pizza casera / juntada'
    },
    sab: {
      desayuno: 'Mate + huevos',
      almuerzo: 'Asado / Bondiola',
      merienda: 'Mate',
      cena: 'Libre / Liviano'
    },
    dom: {
      desayuno: 'Mate + tostadas',
      almuerzo: 'Pastas / Comida familia',
      merienda: 'Mate',
      cena: 'Sopa / Omelette rápido'
    }
  },
  favoriteMeals: [
    'Huevos con carne molida de pollo',
    'Pechuga a la plancha con arroz',
    'Omelette jamón y queso',
    'Bife con ensalada',
    'Milanesas al horno',
    'Revuelto de zapallito',
    'Tarta de verdura'
  ],
  shoppingList: [
    { id: 'sh-1', name: 'Maple de huevos', quantity: '2 maples', category: 'verdu_carne', checked: false, estimatedArs: 11000 },
    { id: 'sh-2', name: 'Pechuga / Carne molida de pollo', quantity: '2 kg', category: 'verdu_carne', checked: false, estimatedArs: 14000 },
    { id: 'sh-3', name: 'Queso cremoso y jamón', quantity: '200g c/u', category: 'super', checked: false, estimatedArs: 6500 },
    { id: 'sh-4', name: 'Yerba + Mate cocido', quantity: '1 kg + 1 caja', category: 'super', checked: false, estimatedArs: 5500 },
    { id: 'sh-5', name: 'Creatina / Vitaminas', quantity: 'Revisar stock', category: 'farmacia', checked: false }
  ],
  medications: [
    {
      id: 'med-1',
      name: 'Vacuna / Ozempic Semanal',
      scheduleNote: 'Aplicar 1 vez por semana (Martes 10:30 hs)',
      dosesRemaining: 2,
      alertThreshold: 1,
      historyDates: []
    }
  ],
  appointments: [
    {
      id: 'apt-1',
      title: 'Sobreturno Doc. Obesidad (Nueva receta)',
      place: 'Sanatorio Allende',
      date: '2026-12-22',
      time: '10:00',
      notes: 'Pedir receta para próximo mes de vacuna',
      completed: false
    },
    {
      id: 'apt-2',
      title: 'Control Nutricionista',
      place: 'Consultorio',
      date: '2026-12-29',
      time: '16:30',
      notes: 'Llevar últimos estudios de laboratorio',
      completed: false
    }
  ]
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
