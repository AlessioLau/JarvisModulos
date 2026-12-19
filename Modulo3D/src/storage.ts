import { Farm3DState, Order3DStage } from './types';

export const FARM3D_STORAGE_KEY = 'jarvis_3d_state_v1';

export const ORDER_3D_STAGES: { id: Order3DStage; label: string; colorClass: string }[] = [
  { id: 'modelando', label: 'Modelando', colorClass: 'bg-indigo-950 text-indigo-300 border-indigo-700' },
  { id: 'en_cola', label: 'En cola', colorClass: 'bg-slate-800 text-slate-300 border-slate-600' },
  { id: 'imprimiendo', label: 'Imprimiendo', colorClass: 'bg-emerald-950 text-emerald-300 border-emerald-700' },
  { id: 'postproceso', label: 'Postproceso', colorClass: 'bg-amber-950 text-amber-300 border-amber-700' },
  { id: 'listo', label: 'Listo ✓', colorClass: 'bg-cyan-950 text-cyan-300 border-cyan-600' }
];

export const createInitialFarm3DState = (): Farm3DState => ({
  printers: [],
  orders3d: [],
  filamentStock: []
});

/**
 * Loads Modulo3D state. If opening for the first time on a device that still has
 * printers/orders/filaments inside legacy jarvis_cerebro_state_v1, migrates them cleanly.
 */
export const loadFarm3DState = (): Farm3DState => {
  try {
    const raw = localStorage.getItem(FARM3D_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialFarm3DState();
      const legacyRaw = localStorage.getItem('jarvis_cerebro_state_v1');
      if (legacyRaw) {
        try {
          const legacy = JSON.parse(legacyRaw);
          if (Array.isArray(legacy.printers) && legacy.printers.length > 0) {
            initial.printers = legacy.printers;
          }
          if (Array.isArray(legacy.orders3d) && legacy.orders3d.length > 0) {
            initial.orders3d = legacy.orders3d;
          }
          if (Array.isArray(legacy.filamentStock) && legacy.filamentStock.length > 0) {
            initial.filamentStock = legacy.filamentStock;
          }
        } catch {
          // ignore legacy parse error
        }
      }
      saveFarm3DState(initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<Farm3DState>;
    return {
      printers: Array.isArray(parsed.printers) ? parsed.printers : [],
      orders3d: Array.isArray(parsed.orders3d) ? parsed.orders3d : [],
      filamentStock: Array.isArray(parsed.filamentStock) ? parsed.filamentStock : []
    };
  } catch {
    return createInitialFarm3DState();
  }
};

export const saveFarm3DState = (state: Farm3DState) => {
  try {
    localStorage.setItem(FARM3D_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving 3D farm state', e);
  }
};

/**
 * Standalone-safe helper to push a 3D filament/part directly into ModuloSalud's Shopping List
 */
export const push3DItemToSaludShoppingList = (
  name: string,
  quantity: string,
  estimatedArs?: number
): boolean => {
  try {
    const key = 'jarvis_salud_state_v1';
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    const list: Array<{
      id: string;
      name: string;
      quantity?: string;
      category: string;
      checked: boolean;
      estimatedArs?: number;
    }> = Array.isArray(parsed.shoppingList) ? parsed.shoppingList : [];

    const exists = list.some(
      (i) => !i.checked && i.name.trim().toLowerCase() === name.trim().toLowerCase()
    );
    if (exists) return false;

    const updated = {
      ...parsed,
      shoppingList: [
        {
          id: `sh-3d-${Date.now()}`,
          name: name.trim(),
          quantity,
          category: 'insumos_3d',
          checked: false,
          estimatedArs
        },
        ...list
      ]
    };
    localStorage.setItem(key, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.error('Error pushing 3D item to shopping list', e);
    return false;
  }
};
