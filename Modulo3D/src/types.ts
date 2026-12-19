export type PrinterStatus = 'printing' | 'idle' | 'maintenance';

export interface Printer3D {
  id: string;
  name: string;
  nickname: string;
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

export interface FilamentStockItem {
  id: string;
  name: string;
  colorHex: string;
  material: string; // PLA, PETG, TPU, Repuesto, Accesorio
  gramsRemaining: number;
  maxCapacity: number;
  spoolPriceArs: number;
  lowThreshold: number;
  isAccessory?: boolean;
  unit?: string; // 'g' | 'u'
}

export interface Farm3DState {
  printers: Printer3D[];
  orders3d: Order3D[];
  filamentStock: FilamentStockItem[];
}

export type Farm3DTab = 'machines' | 'calculator' | 'stock';
