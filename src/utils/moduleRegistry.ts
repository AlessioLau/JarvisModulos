export type ConfigurableModuleId =
  | 'dump'
  | 'calendario'
  | 'cerebro'
  | 'finanzas'
  | 'farm3d'
  | 'salud'
  | 'facu'
  | 'proyectos';

export interface ModuleDefinition {
  id: ConfigurableModuleId;
  name: string;
  shortLabel: string;
  tagline: string;
  tier: 'core' | 'addon';
  accentClass: string;
  features: string[];
}

export const ENABLED_MODULES_STORAGE_KEY = 'jarvis_enabled_modules_v1';

export const CORE_MODULE_IDS: ConfigurableModuleId[] = ['dump', 'calendario', 'cerebro'];

export const MODULE_CATALOG: ModuleDefinition[] = [
  // CORE (Siempre activos en la base)
  {
    id: 'dump',
    name: 'Dump & Backlinks',
    shortLabel: 'Dump',
    tagline: 'Captura libre por bloques o bloc continuo con menciones #/@ y conexiones',
    tier: 'core',
    accentClass: 'border-indigo-500/50 bg-indigo-950/30 text-indigo-300',
    features: ['Bloques + Modo Bloc Libre', 'Auto-detección de temas', 'Conversión en 1 clic']
  },
  {
    id: 'calendario',
    name: 'Rutina & Calendario',
    shortLabel: 'Rutina',
    tagline: 'Rutinario, tareas obligatorias, rollover inteligente y bóveda de recompensas',
    tier: 'core',
    accentClass: 'border-cyan-500/50 bg-cyan-950/30 text-cyan-300',
    features: ['Hábitos por día de semana', 'Recompensas con candado', 'Racha e historial']
  },
  {
    id: 'cerebro',
    name: 'Cerebro & Notas',
    shortLabel: 'Cerebro',
    tagline: 'Matriz de acción en 4 columnas vinculada en vivo a tu rutina diaria + notas',
    tier: 'core',
    accentClass: 'border-purple-500/50 bg-purple-950/30 text-purple-300',
    features: ['Urgente / Planificar / Delegar', 'Sync vivo con Rutina', 'Notas permanentes']
  },

  // ADD-ONS (Opcionales / Agregables por usuario)
  {
    id: 'finanzas',
    name: 'Finanzas ARS / USD',
    shortLabel: 'Finanzas',
    tagline: 'Control multimoneda, presupuestos, metas, cuotas, deudas y créditos',
    tier: 'addon',
    accentClass: 'border-emerald-500/50 bg-emerald-950/30 text-emerald-300',
    features: ['ARS + USD editable', 'Presupuestos y metas', 'Splits, deudas y créditos']
  },
  {
    id: 'farm3d',
    name: 'Granja 3D',
    shortLabel: '3D',
    tagline: 'Gestión de impresoras 3D, pedidos por cliente, calculadora de costos y stock',
    tier: 'addon',
    accentClass: 'border-orange-500/50 bg-orange-950/30 text-orange-300',
    features: ['Estado de impresoras', 'Calculadora minorista/mayorista', 'Stock de filamentos']
  },
  {
    id: 'salud',
    name: 'Salud & Comidas',
    shortLabel: 'Salud',
    tagline: 'Almanaque semanal de comidas, lista de compras, medicación y turnos médicos',
    tier: 'addon',
    accentClass: 'border-teal-500/50 bg-teal-950/30 text-teal-300',
    features: ['Menú semanal Lun–Dom', 'Compras → Finanzas', 'Dosis y turnos médicos']
  },
  {
    id: 'facu',
    name: 'Facultad',
    shortLabel: 'Facu',
    tagline: 'Materias, clases vistas, parciales, links de apuntes, horarios y promedio',
    tier: 'addon',
    accentClass: 'border-violet-500/50 bg-violet-950/30 text-violet-300',
    features: ['Cuenta regresiva finales', 'Grilla semanal cursado', 'Promedio y avance carrera']
  },
  {
    id: 'proyectos',
    name: 'Proyectos Tech & Laburo',
    shortLabel: 'Proyectos',
    tagline: 'Centro de mando para proyectos propios y clientes: foco WIP, ¿en qué quedé?, bugs y ficha técnica',
    tier: 'addon',
    accentClass: 'border-sky-500/50 bg-sky-950/30 text-sky-300',
    features: ['Límite de foco activo', '¿En qué quedé? + Bitácora', 'Tareas → Rutina y ficha técnica']
  }
];

const hasNonEmptyData = (key: string, arrayFields: string[]): boolean => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return arrayFields.some((f) => Array.isArray(parsed[f]) && parsed[f].length > 0);
  } catch {
    return false;
  }
};

/**
 * Loads user's enabled modules.
 * - New / clean users start ONLY with CORE modules: ['dump', 'calendario', 'cerebro'].
 * - Existing users who already have real data in optional modules get them auto-enabled on first migration.
 * - Core modules are always guaranteed to remain active.
 */
export const loadEnabledModules = (): ConfigurableModuleId[] => {
  try {
    const raw = localStorage.getItem(ENABLED_MODULES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const validIds = new Set(MODULE_CATALOG.map((m) => m.id));
        const filtered = parsed.filter((id): id is ConfigurableModuleId => validIds.has(id));
        const merged = Array.from(new Set<ConfigurableModuleId>([...CORE_MODULE_IDS, ...filtered]));
        return merged;
      }
    }

    // First-time init: start with CORE modules, plus auto-enable any add-on that already has user data
    const initial: ConfigurableModuleId[] = [...CORE_MODULE_IDS];
    if (
      hasNonEmptyData('jarvis_finanzas_state_v1', [
        'transactions',
        'budgets',
        'goals',
        'subscriptions',
        'installments',
        'debts',
        'credits'
      ])
    ) {
      initial.push('finanzas');
    }
    if (hasNonEmptyData('jarvis_3d_state_v1', ['printers', 'orders3d', 'filamentStock'])) {
      initial.push('farm3d');
    }
    if (
      hasNonEmptyData('jarvis_salud_state_v1', ['shoppingList', 'medications', 'appointments'])
    ) {
      initial.push('salud');
    }
    if (hasNonEmptyData('jarvis_facu_state_v1', ['subjects', 'schedule'])) {
      initial.push('facu');
    }
    if (hasNonEmptyData('jarvis_proyectos_state_v1', ['projects'])) {
      initial.push('proyectos');
    }

    saveEnabledModules(initial);
    return initial;
  } catch {
    return [...CORE_MODULE_IDS];
  }
};

export const saveEnabledModules = (ids: ConfigurableModuleId[]) => {
  try {
    const normalized = Array.from(new Set<ConfigurableModuleId>([...CORE_MODULE_IDS, ...ids]));
    localStorage.setItem(ENABLED_MODULES_STORAGE_KEY, JSON.stringify(normalized));
  } catch (e) {
    console.error('Error saving enabled modules', e);
  }
};
