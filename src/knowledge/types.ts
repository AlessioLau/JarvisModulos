export type TopicKind = 'cliente' | 'maquina' | 'materia' | 'proyecto' | 'persona' | 'tema';

export type EntityType =
  | 'dump'
  | 'topic'
  | 'task'
  | 'transaction'
  | 'card'
  | 'order3d'
  | 'printer'
  | 'note';

export interface JarvisTopic {
  id: string;
  name: string;
  slug: string;
  kind: TopicKind;
  aliases: string[]; // exact word/phrase aliases for auto-detection
  colorHex: string;
}

export interface DumpBlock {
  id: string;
  date: string; // 'YYYY-MM-DD'
  createdAt: string; // ISO datetime
  parentId?: string; // optional parent DumpBlock id for indented sub-blocks
  text: string;
  order: number;
}

export interface EntityLink {
  id: string;
  fromType: EntityType;
  fromId: string;
  toType: EntityType;
  toId: string;
  origin: 'auto' | 'manual';
  label?: string; // human-readable snapshot label (e.g. "Gasto $20.000", "Tarea hoy")
  createdAt: string;
}

export interface KnowledgeState {
  blocks: DumpBlock[];
  topics: JarvisTopic[];
  links: EntityLink[];
}

export interface CrossModuleMatch {
  type: EntityType;
  id: string;
  title: string;
  subtitle?: string;
  date?: string;
  badge?: string;
  completed?: boolean;
  amountText?: string;
  linkOrigin?: 'direct' | 'topic';
}

export interface ContextBundle {
  targetType: EntityType;
  targetId: string;
  title: string;
  subtitle?: string;
  colorHex?: string;
  relatedTopics: JarvisTopic[];
  dumpMentions: (DumpBlock & { linkOrigin: 'direct' | 'topic' })[];
  tasks: CrossModuleMatch[];
  cards: CrossModuleMatch[];
  transactions: CrossModuleMatch[];
  orders3d: CrossModuleMatch[];
  printers: CrossModuleMatch[];
  notes: CrossModuleMatch[];
  financeSummaryArs: number;
  financeSummaryUsd: number;
}
