export type ProjectKind = 'propio' | 'cliente' | 'freelance';

export type ProjectStatus =
  | 'en_foco'
  | 'idea'
  | 'pausado'
  | 'bloqueado'
  | 'produccion'
  | 'archivado';

export type ProjectItemKind = 'hito' | 'bug' | 'idea' | 'infra';

export type ProjectPriority = 'alta' | 'media' | 'baja';

export type BillingStatus =
  | 'sin_cotizar'
  | 'presupuestado'
  | 'en_curso'
  | 'cobrado_parcial'
  | 'cobrado';

export interface ProjectItem {
  id: string;
  title: string;
  kind: ProjectItemKind;
  priority: ProjectPriority;
  done: boolean;
  createdAt: string;
  doneAt?: string;
  sentToRoutineDate?: string;
}

export interface ProjectLogEntry {
  id: string;
  date: string; // ISO string
  summary: string;
  nextStepSnapshot?: string;
  hours?: number;
}

export interface ProjectLink {
  id: string;
  label: string;
  url: string;
}

export interface TechProject {
  id: string;
  name: string;
  code: string; // Ej: "JRV", "SND", "HEL"
  summary: string;
  kind: ProjectKind;
  status: ProjectStatus;
  clientName?: string; // Ej: "Ana (BFG) • Sendbox"
  stack: string[];
  // Contexto "¿En qué quedé?"
  lastProgress: string;
  nextStep: string;
  blocker?: string;
  // Ficha técnica
  repoUrl?: string;
  deployUrl?: string;
  localPath?: string;
  infraSummary?: string; // Ej: "VPS + SQL Server + GeneXus"
  techNotes: string;
  links: ProjectLink[];
  // Tareas, bugs, ideas e hitos
  items: ProjectItem[];
  // Bitácora cronológica de sesiones / checkpoints
  logs: ProjectLogEntry[];
  // Seguimiento de horas / cobro (útil en Clientes y Freelance)
  estimatedHours?: number;
  loggedHours: number;
  budgetAmount?: number;
  budgetCurrency: 'ARS' | 'USD';
  billingStatus?: BillingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectsState {
  wipLimit: number; // Límite de proyectos "En Foco" recomendados a la vez
  projects: TechProject[];
}

export type ProjectWorkspaceTab = 'contexto' | 'tareas' | 'ficha' | 'cliente';
