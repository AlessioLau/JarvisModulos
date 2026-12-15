export type BoardColumnId = 'urgente' | 'planificar' | 'delegar' | 'recordatorio';

export type BrainArea = 'send' | '3d' | 'facu' | 'proyectos' | 'salud' | 'personal';

export interface SubItem {
  id: string;
  text: string;
  done: boolean;
}

export interface BrainCard {
  id: string;
  title: string;
  description?: string;
  column: BoardColumnId;
  area: BrainArea;
  person?: string; // e.g. Ana, Thiago, Lobsan, Pa
  dueDate?: string; // YYYY-MM-DD
  completed: boolean;
  subtasks?: SubItem[];
  createdAt: string;
  // Bidirectional live link to ModuloCalendario
  linkedTaskId?: string;
  linkedTaskDate?: string; // YYYY-MM-DD
  originDate?: string; // If elevated from a day in ModuloCalendario
}

export type PrinterStatus = 'printing' | 'idle' | 'maintenance';

export interface Printer3D {
  id: string;
  name: string; // e.g. Creality Hi Combo
  nickname: string; // e.g. Hi, Messi, WD, AK2N
  model: string;
  status: PrinterStatus;
  currentJob?: string;
  filament?: string;
  estimatedHours?: string;
  note?: string;
}

export type Order3DStage = 'modelando' | 'en_cola' | 'imprimiendo' | 'postproceso' | 'listo';

export interface Order3D {
  id: string;
  client: string;
  title: string;
  quantityDone: number;
  quantityTotal: number;
  stage: Order3DStage;
  priceArs?: number;
  assignedPrinterId?: string;
  dueDate?: string;
  note?: string;
}

export interface BrainNote {
  id: string;
  title: string;
  content: string;
  area: BrainArea;
  pinned?: boolean;
  updatedAt: string;
}

export interface FilamentStockItem {
  id: string;
  name: string;
  colorHex: string;
  material: string; // PLA, PETG, TPU, Repuesto, Accesorio
  gramsRemaining: number; // grams for filament, units for accessory
  maxCapacity: number; // 1000g for spool, or target stock units
  spoolPriceArs: number;
  lowThreshold: number;
  isAccessory?: boolean;
  unit?: string; // 'g' | 'u'
}

export interface BrainState {
  scratchpad: string; // Raw Brain Dump inbox text
  cards: BrainCard[];
  printers: Printer3D[];
  orders3d: Order3D[];
  notes: BrainNote[];
  filamentStock?: FilamentStockItem[];
}

export type ViewMode = 'mobile' | 'desktop';
export type ActiveSection = 'board' | 'farm3d' | 'dump' | 'notes';
