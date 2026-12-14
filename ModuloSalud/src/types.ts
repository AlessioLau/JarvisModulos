export type DayOfWeekKey = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

export type MealSlot = 'desayuno' | 'almuerzo' | 'merienda' | 'cena';

export interface DayMealPlan {
  desayuno: string;
  almuerzo: string;
  merienda: string;
  cena: string;
}

export type ShoppingCategory = 'super' | 'verdu_carne' | 'casa' | 'insumos_3d' | 'farmacia';

export interface ShoppingItem {
  id: string;
  name: string;
  quantity?: string;
  category: ShoppingCategory;
  checked: boolean;
  estimatedArs?: number;
}

export interface MedicationTracker {
  id: string;
  name: string; // e.g. Ozempic / Vacuna semanal
  scheduleNote: string; // e.g. "Todos los martes 10:30hs"
  dosesRemaining: number;
  alertThreshold: number; // e.g. 1 -> alert to request appointment
  historyDates: string[]; // ['2026-12-08', ...]
}

export interface MedicalAppointment {
  id: string;
  title: string; // e.g. Ecografías Allende Nueva Córdoba
  place: string;
  date: string; // YYYY-MM-DD
  time?: string; // 10:00
  notes?: string; // e.g. "6 hs ayuno"
  completed: boolean;
}

export interface HealthState {
  meals: Record<DayOfWeekKey, DayMealPlan>;
  favoriteMeals: string[];
  shoppingList: ShoppingItem[];
  medications: MedicationTracker[];
  appointments: MedicalAppointment[];
}

export type HealthTab = 'meals' | 'shopping' | 'medical';
