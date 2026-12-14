import {
  ContextBundle,
  CrossModuleMatch,
  DumpBlock,
  EntityLink,
  EntityType,
  JarvisTopic,
  KnowledgeState,
  TopicKind
} from './types';
import {
  getSavedRecords,
  saveRecords,
  getTaskTemplates,
  getMicroHabitTemplates,
  createDayRecordFromTemplate,
  calculateRecordStats,
  getTodayKey
} from '../../ModuloCalendario/src/utils/storage';
import { loadFinanceState, saveFinanceState } from '../../ModuloFinanzas/src/utils/storage';
import { formatMoney } from '../../ModuloFinanzas/src/utils/currency';
import { CategoryId, Currency, TransactionType } from '../../ModuloFinanzas/src/types';
import { loadBrainState, saveBrainState } from '../../ModuloCerebro/src/utils/storage';
import { BoardColumnId, BrainArea } from '../../ModuloCerebro/src/types';
import { format, subDays } from 'date-fns';

export const KNOWLEDGE_STORAGE_KEY = 'jarvis_knowledge_graph_v1';

export const TOPIC_KINDS: { id: TopicKind; label: string; prefix: string; defaultColor: string }[] = [
  { id: 'proyecto', label: 'Proyecto / Laburo', prefix: '#', defaultColor: '#22d3ee' },
  { id: 'cliente', label: 'Cliente', prefix: '@', defaultColor: '#fb923c' },
  { id: 'persona', label: 'Persona', prefix: '@', defaultColor: '#f472b6' },
  { id: 'maquina', label: 'Impresora / Equipo', prefix: '#', defaultColor: '#f97316' },
  { id: 'materia', label: 'Materia Facu', prefix: '#', defaultColor: '#a855f7' },
  { id: 'tema', label: 'Tema / Hábito', prefix: '#', defaultColor: '#10b981' }
];

export const DEFAULT_TOPICS: JarvisTopic[] = [
  {
    id: 'top-hi',
    name: 'Creality Hi',
    slug: 'hi',
    kind: 'maquina',
    aliases: ['hi', 'creality hi', 'boquilla hi'],
    colorHex: '#f97316'
  },
  {
    id: 'top-lobsan',
    name: 'Lobsan',
    slug: 'lobsan',
    kind: 'cliente',
    aliases: ['lobsan'],
    colorHex: '#fb923c'
  },
  {
    id: 'top-sendbox',
    name: 'Sendbox',
    slug: 'sendbox',
    kind: 'proyecto',
    aliases: ['sendbox', 'send', 'bfg', 'autogestion', 'autogestión', 'sitrack', 'paycloud'],
    colorHex: '#38bdf8'
  },
  {
    id: 'top-coopta',
    name: 'Coopta',
    slug: 'coopta',
    kind: 'proyecto',
    aliases: ['coopta', 'picking'],
    colorHex: '#06b6d4'
  },
  {
    id: 'top-am1',
    name: 'AM1',
    slug: 'am1',
    kind: 'materia',
    aliases: ['am1', 'analisis matematico'],
    colorHex: '#a855f7'
  },
  {
    id: 'top-aco',
    name: 'ACO',
    slug: 'aco',
    kind: 'materia',
    aliases: ['aco'],
    colorHex: '#c084fc'
  },
  {
    id: 'top-jarvis',
    name: 'Jarvis',
    slug: 'jarvis',
    kind: 'proyecto',
    aliases: ['jarvis', 'olua', 'vps', 'hostinger'],
    colorHex: '#22d3ee'
  },
  {
    id: 'top-ana',
    name: 'Ana',
    slug: 'ana',
    kind: 'persona',
    aliases: ['ana'],
    colorHex: '#f472b6'
  },
  {
    id: 'top-thiago',
    name: 'Thiago',
    slug: 'thiago',
    kind: 'persona',
    aliases: ['thiago'],
    colorHex: '#818cf8'
  },
  {
    id: 'top-gym',
    name: 'Gym',
    slug: 'gym',
    kind: 'tema',
    aliases: ['gym', 'gimnasio'],
    colorHex: '#10b981'
  },
  {
    id: 'top-pa',
    name: 'Pa (Pedidos)',
    slug: 'pa',
    kind: 'cliente',
    aliases: ['pedido de pa', 'vasos pa', 'marine pa', 'pedido pa'],
    colorHex: '#fbbf24'
  }
];

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const normalizeForMatch = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Matches topics against text using whole-word boundaries (accent-insensitive)
 * plus explicit #slug or @slug mentions.
 */
export const detectTopicsInText = (text: string, topics: JarvisTopic[]): JarvisTopic[] => {
  if (!text.trim()) return [];
  const normText = normalizeForMatch(text);
  const matched: JarvisTopic[] = [];

  for (const topic of topics) {
    const candidates = new Set<string>([
      normalizeForMatch(topic.name),
      normalizeForMatch(topic.slug),
      ...topic.aliases.map(normalizeForMatch)
    ]);

    let isMatch = false;
    for (const term of candidates) {
      if (!term || term.length < 2) continue;
      // Match explicit #term or @term OR standalone word/phrase
      const regex = new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}([^a-z0-9]|$)`, 'i');
      if (regex.test(normText)) {
        isMatch = true;
        break;
      }
    }

    if (isMatch) {
      matched.push(topic);
    }
  }

  return matched;
};

/**
 * Extracts amount & currency hint from a natural dump line, e.g.:
 * "Compre boquilla para hi 20k" -> { amount: 20000, currency: 'ARS' }
 * "Pague hosting 15 usd" -> { amount: 15, currency: 'USD' }
 */
export const extractMoneyHint = (
  text: string
): { amount: number | null; currency: Currency; type: TransactionType } => {
  const low = text.toLowerCase();
  const isUsd = /\b(usd|u\$s|us\$|dolares|dólares|dolar|dólar)\b/.test(low);
  const isIncome = /\b(cobre|cobré|me pago|me pagó|sueldo|ingreso|me transfirio)\b/.test(low);

  // Match "20k", "8,4k", "24.5k"
  const kMatch = low.match(/(\d+(?:[.,]\d+)?)\s*k\b/);
  if (kMatch) {
    const val = parseFloat(kMatch[1].replace(',', '.')) * 1000;
    return { amount: val, currency: isUsd ? 'USD' : 'ARS', type: isIncome ? 'income' : 'expense' };
  }

  // Match "$ 21000", "$21.000", "21000"
  const numMatch = low.match(/(?:\$|usd\s*|us\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d{1,2})?)/);
  if (numMatch) {
    const rawNum = numMatch[1];
    // Handle es-AR thousands separator like 21.000
    const normalized =
      rawNum.includes('.') && rawNum.split('.').pop()?.length === 3
        ? rawNum.replace(/\./g, '')
        : rawNum.replace(',', '.');
    const val = parseFloat(normalized);
    if (!isNaN(val) && val > 0) {
      return { amount: val, currency: isUsd ? 'USD' : 'ARS', type: isIncome ? 'income' : 'expense' };
    }
  }

  return { amount: null, currency: isUsd ? 'USD' : 'ARS', type: isIncome ? 'income' : 'expense' };
};

export const createSeedKnowledgeState = (): KnowledgeState => {
  const today = new Date();
  const d0 = format(today, 'yyyy-MM-dd');
  const d1 = format(subDays(today, 1), 'yyyy-MM-dd');
  const d2 = format(subDays(today, 2), 'yyyy-MM-dd');

  const blocks: DumpBlock[] = [
    {
      id: 'blk-1',
      date: d2,
      createdAt: `${d2}T18:20:00`,
      text: 'Compre boquilla para Hi 20k y 10 maquinas de reloj 23k para pedido @Lobsan',
      order: 1
    },
    {
      id: 'blk-2',
      date: d1,
      createdAt: `${d1}T11:10:00`,
      text: 'Reunion #Sendbox con @Thiago: falta que @Ana termine calculo de tarifa por tipo de bulto',
      order: 1
    },
    {
      id: 'blk-3',
      date: d1,
      createdAt: `${d1}T21:40:00`,
      text: 'Desatascar boquilla #Hi — bajar 10 grados al perfil de extrusor PLA',
      order: 2
    },
    {
      id: 'blk-4',
      date: d0,
      createdAt: `${d0}T09:15:00`,
      text: 'Avanzar con #Jarvis: dump por bloques con backlinks bidireccionales antes de pasar a GeneXus',
      order: 1
    },
    {
      id: 'blk-5',
      date: d0,
      createdAt: `${d0}T09:16:00`,
      text: 'Repasar parcial de #AM1 y preparar final de #ACO hoy 3hs',
      order: 2
    }
  ];

  const links: EntityLink[] = [];
  for (const blk of blocks) {
    const matched = detectTopicsInText(blk.text, DEFAULT_TOPICS);
    for (const top of matched) {
      links.push({
        id: `lnk-seed-${blk.id}-${top.id}`,
        fromType: 'dump',
        fromId: blk.id,
        toType: 'topic',
        toId: top.id,
        origin: 'auto',
        createdAt: blk.createdAt
      });
    }
  }

  return {
    blocks,
    topics: DEFAULT_TOPICS,
    links
  };
};

export const loadKnowledgeState = (): KnowledgeState => {
  try {
    const raw = localStorage.getItem(KNOWLEDGE_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedKnowledgeState();
      saveKnowledgeState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<KnowledgeState>;
    return {
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
      topics: Array.isArray(parsed.topics) && parsed.topics.length > 0 ? parsed.topics : DEFAULT_TOPICS,
      links: Array.isArray(parsed.links) ? parsed.links : []
    };
  } catch (e) {
    console.error('Error loading knowledge state', e);
    return createSeedKnowledgeState();
  }
};

export const saveKnowledgeState = (state: KnowledgeState) => {
  try {
    localStorage.setItem(KNOWLEDGE_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving knowledge state', e);
  }
};

/**
 * Rebuilds auto-links from a specific DumpBlock to all matching topics,
 * preserving manual links and entity conversion links.
 */
export const syncAutoTopicLinksForBlock = (
  block: DumpBlock,
  topics: JarvisTopic[],
  existingLinks: EntityLink[]
): EntityLink[] => {
  const withoutOldAuto = existingLinks.filter(
    (l) => !(l.fromType === 'dump' && l.fromId === block.id && l.toType === 'topic' && l.origin === 'auto')
  );

  const manualTopicIds = new Set(
    withoutOldAuto
      .filter((l) => l.fromType === 'dump' && l.fromId === block.id && l.toType === 'topic')
      .map((l) => l.toId)
  );

  const detected = detectTopicsInText(block.text, topics);
  const newLinks: EntityLink[] = detected
    .filter((t) => !manualTopicIds.has(t.id))
    .map((t) => ({
      id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fromType: 'dump',
      fromId: block.id,
      toType: 'topic',
      toId: t.id,
      origin: 'auto',
      createdAt: new Date().toISOString()
    }));

  return [...withoutOldAuto, ...newLinks];
};

/**
 * Gets all topics linked (auto or manual) to a DumpBlock.
 */
export const getTopicsForBlock = (blockId: string, state: KnowledgeState): JarvisTopic[] => {
  const topicIds = new Set(
    state.links
      .filter((l) => l.fromType === 'dump' && l.fromId === blockId && l.toType === 'topic')
      .map((l) => l.toId)
  );
  return state.topics.filter((t) => topicIds.has(t.id));
};

/**
 * Gets all direct entity links (task, transaction, card, note, order3d) created from a DumpBlock.
 */
export const getEntityLinksForBlock = (blockId: string, state: KnowledgeState): EntityLink[] => {
  return state.links.filter(
    (l) => l.fromType === 'dump' && l.fromId === blockId && l.toType !== 'topic'
  );
};

/**
 * Resolves full bidirectional context across Dump, Calendario, Finanzas & Cerebro
 * for either a Topic OR any specific entity (task, transaction, card, order3d, note, dump).
 */
export const resolveContextBundle = (
  targetType: EntityType,
  targetId: string,
  state: KnowledgeState,
  overrideTitle?: string
): ContextBundle => {
  const records = getSavedRecords();
  const finance = loadFinanceState();
  const brain = loadBrainState();

  let title = overrideTitle || 'Contexto';
  let subtitle = '';
  let colorHex = '#22d3ee';
  let activeTopics: JarvisTopic[] = [];

  // Identify matching topics based on target
  if (targetType === 'topic') {
    const found = state.topics.find((t) => t.id === targetId);
    if (found) {
      title = found.name;
      subtitle = `${TOPIC_KINDS.find((k) => k.id === found.kind)?.label || found.kind} • Alias: ${found.aliases.join(', ')}`;
      colorHex = found.colorHex;
      activeTopics = [found];
    }
  } else if (targetType === 'dump') {
    const blk = state.blocks.find((b) => b.id === targetId);
    if (blk) {
      title = blk.text;
      subtitle = `Bloque del Dump • ${blk.date}`;
      activeTopics = getTopicsForBlock(blk.id, state);
    }
  } else {
    // Find topics mentioned in the entity's own title or linked via dump blocks
    const directDumpIds = state.links
      .filter((l) => l.toType === targetType && l.toId === targetId && l.fromType === 'dump')
      .map((l) => l.fromId);

    const topicMap = new Map<string, JarvisTopic>();
    if (overrideTitle) {
      for (const t of detectTopicsInText(overrideTitle, state.topics)) {
        topicMap.set(t.id, t);
      }
    }
    for (const dId of directDumpIds) {
      for (const t of getTopicsForBlock(dId, state)) {
        topicMap.set(t.id, t);
      }
    }
    activeTopics = Array.from(topicMap.values());
  }

  const activeTopicIds = new Set(activeTopics.map((t) => t.id));

  // 1. DUMP MENTIONS
  const dumpMap = new Map<string, DumpBlock & { linkOrigin: 'direct' | 'topic' }>();

  // Direct links to/from this target
  for (const l of state.links) {
    if (l.fromType === 'dump' && l.toType === targetType && l.toId === targetId) {
      const blk = state.blocks.find((b) => b.id === l.fromId);
      if (blk) dumpMap.set(blk.id, { ...blk, linkOrigin: 'direct' });
    }
    if (l.toType === 'dump' && l.fromType === targetType && l.fromId === targetId) {
      const blk = state.blocks.find((b) => b.id === l.toId);
      if (blk) dumpMap.set(blk.id, { ...blk, linkOrigin: 'direct' });
    }
  }

  // Topic-linked dump blocks
  for (const l of state.links) {
    if (l.fromType === 'dump' && l.toType === 'topic' && activeTopicIds.has(l.toId)) {
      const blk = state.blocks.find((b) => b.id === l.fromId);
      if (blk && !dumpMap.has(blk.id)) {
        dumpMap.set(blk.id, { ...blk, linkOrigin: 'topic' });
      }
    }
  }

  // Fallback text search if targeting a specific entity with a title and no topics
  if (targetType !== 'topic' && targetType !== 'dump' && overrideTitle && activeTopics.length === 0) {
    const normTitle = normalizeForMatch(overrideTitle);
    for (const blk of state.blocks) {
      if (!dumpMap.has(blk.id) && normalizeForMatch(blk.text).includes(normTitle.slice(0, 18))) {
        dumpMap.set(blk.id, { ...blk, linkOrigin: 'topic' });
      }
    }
  }

  const dumpMentions = Array.from(dumpMap.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  // Helper to test if a cross-module text matches activeTopics
  const matchesActiveTopics = (text: string): boolean => {
    if (activeTopics.length === 0) return false;
    const detected = detectTopicsInText(text, activeTopics);
    return detected.length > 0;
  };

  // Direct linked entity IDs from dump mentions or target
  const directLinkedIdsByType = (type: EntityType): Set<string> => {
    const ids = new Set<string>();
    for (const l of state.links) {
      if (l.fromType === targetType && l.fromId === targetId && l.toType === type) {
        ids.add(l.toId);
      }
      if (l.fromType === 'dump' && dumpMap.has(l.fromId) && l.toType === type) {
        ids.add(l.toId);
      }
    }
    return ids;
  };

  // 2. TASKS IN CALENDARIO
  const directTaskIds = directLinkedIdsByType('task');
  const tasks: CrossModuleMatch[] = [];
  for (const [dateStr, rec] of Object.entries(records)) {
    for (const t of rec.tasks) {
      const isDirect = directTaskIds.has(t.id);
      const isTopicMatch = matchesActiveTopics(`${t.title} ${t.description || ''}`);
      if (isDirect || isTopicMatch) {
        tasks.push({
          type: 'task',
          id: t.id,
          title: t.title,
          subtitle: t.description,
          date: dateStr,
          badge: t.category === 'mandatory' ? 'Obligatoria' : t.category === 'reward' ? 'Recompensa' : 'Pendiente',
          completed: t.completed,
          linkOrigin: isDirect ? 'direct' : 'topic'
        });
      }
    }
  }
  tasks.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // 3. TRANSACTIONS IN FINANZAS
  const directTxIds = directLinkedIdsByType('transaction');
  const transactions: CrossModuleMatch[] = [];
  let financeSummaryArs = 0;
  let financeSummaryUsd = 0;
  for (const tx of finance.transactions) {
    const isDirect = directTxIds.has(tx.id);
    const isTopicMatch = matchesActiveTopics(`${tx.title} ${tx.note || ''}`);
    if (isDirect || isTopicMatch) {
      const sign = tx.type === 'income' ? 1 : -1;
      if (tx.currency === 'ARS') financeSummaryArs += sign * tx.amount;
      else financeSummaryUsd += sign * tx.amount;

      transactions.push({
        type: 'transaction',
        id: tx.id,
        title: tx.title,
        subtitle: tx.note,
        date: tx.date,
        badge: tx.type === 'income' ? 'Ingreso' : 'Gasto',
        amountText: `${tx.type === 'income' ? '+' : '-'}${formatMoney(tx.amount, tx.currency)}`,
        linkOrigin: isDirect ? 'direct' : 'topic'
      });
    }
  }
  transactions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // 4. CARDS IN CEREBRO
  const directCardIds = directLinkedIdsByType('card');
  const cards: CrossModuleMatch[] = [];
  for (const c of brain.cards) {
    const isDirect = directCardIds.has(c.id);
    const isTopicMatch = matchesActiveTopics(`${c.title} ${c.description || ''} ${c.person || ''}`);
    if (isDirect || isTopicMatch) {
      cards.push({
        type: 'card',
        id: c.id,
        title: c.title,
        subtitle: c.description,
        date: c.createdAt,
        badge: c.column.toUpperCase(),
        completed: c.completed,
        linkOrigin: isDirect ? 'direct' : 'topic'
      });
    }
  }

  // 5. ORDERS 3D & PRINTERS & NOTES
  const orders3d: CrossModuleMatch[] = [];
  for (const o of brain.orders3d) {
    if (matchesActiveTopics(`${o.client} ${o.title} ${o.note || ''}`)) {
      orders3d.push({
        type: 'order3d',
        id: o.id,
        title: `${o.client}: ${o.title}`,
        subtitle: o.note,
        badge: `${o.quantityDone}/${o.quantityTotal} • ${o.stage}`,
        completed: o.stage === 'listo',
        linkOrigin: 'topic'
      });
    }
  }

  const printers: CrossModuleMatch[] = [];
  for (const p of brain.printers) {
    if (matchesActiveTopics(`${p.nickname} ${p.name} ${p.currentJob || ''} ${p.note || ''}`)) {
      printers.push({
        type: 'printer',
        id: p.id,
        title: `${p.nickname} (${p.model})`,
        subtitle: p.currentJob || p.note,
        badge: p.status === 'printing' ? 'Imprimiendo' : p.status === 'maintenance' ? 'Mant.' : 'Libre',
        linkOrigin: 'topic'
      });
    }
  }

  const directNoteIds = directLinkedIdsByType('note');
  const notes: CrossModuleMatch[] = [];
  for (const n of brain.notes) {
    const isDirect = directNoteIds.has(n.id);
    const isTopicMatch = matchesActiveTopics(`${n.title} ${n.content}`);
    if (isDirect || isTopicMatch) {
      notes.push({
        type: 'note',
        id: n.id,
        title: n.title,
        subtitle: n.content.slice(0, 120),
        date: n.updatedAt,
        linkOrigin: isDirect ? 'direct' : 'topic'
      });
    }
  }

  return {
    targetType,
    targetId,
    title,
    subtitle,
    colorHex,
    relatedTopics: activeTopics,
    dumpMentions,
    tasks,
    cards,
    transactions,
    orders3d,
    printers,
    notes,
    financeSummaryArs,
    financeSummaryUsd
  };
};

// --- CROSS-MODULE CONVERTERS (Create entity in target module + bidirectional EntityLink) ---

const inferBrainArea = (text: string): BrainArea => {
  const low = text.toLowerCase();
  if (/\b(send|sendbox|bfg|coopta|autogestion|api|ticket|webhook|ana|thiago)\b/.test(low)) return 'send';
  if (/\b(3d|hi|boquilla|reloj|busto|lobsan|imprimir|filamento|ender|kobra)\b/.test(low)) return '3d';
  if (/\b(am1|aco|bdd|facu|parcial|estudiar|estudio|final)\b/.test(low)) return 'facu';
  if (/\b(jarvis|vps|olua|react|heladeria)\b/.test(low)) return 'proyectos';
  if (/\b(gym|allende|turno|medico|vacuna)\b/.test(low)) return 'salud';
  return 'personal';
};

export const linkBlockToNewCalendarTask = (
  block: DumpBlock,
  category: 'mandatory' | 'optional' = 'optional',
  targetDate: string = getTodayKey()
): EntityLink => {
  const records = getSavedRecords();
  const templates = getTaskTemplates();
  const microLabels = getMicroHabitTemplates();

  const existingDay =
    records[targetDate] || createDayRecordFromTemplate(targetDate, templates, microLabels);

  const taskId = `task-from-dump-${Date.now()}`;
  const cleanTitle = block.text.replace(/^[.\-x*\s]+/i, '').trim();
  const area = inferBrainArea(cleanTitle);

  const updatedDay = calculateRecordStats({
    ...existingDay,
    tasks: [
      ...existingDay.tasks,
      {
        id: taskId,
        title: cleanTitle,
        category,
        completed: false,
        icon: area === '3d' ? 'sparkles' : area === 'send' ? 'code' : area === 'facu' ? 'book' : 'check-circle',
        isOneOff: true,
        area
      }
    ]
  });

  saveRecords({ ...records, [targetDate]: updatedDay });

  return {
    id: `lnk-task-${Date.now()}`,
    fromType: 'dump',
    fromId: block.id,
    toType: 'task',
    toId: taskId,
    origin: 'manual',
    label: `Tarea (${targetDate})`,
    createdAt: new Date().toISOString()
  };
};

export const linkBlockToNewTransaction = (
  block: DumpBlock,
  payload: {
    title: string;
    amount: number;
    currency: Currency;
    type: TransactionType;
    category: CategoryId;
  }
): EntityLink => {
  const fin = loadFinanceState();
  const txId = `tx-from-dump-${Date.now()}`;

  saveFinanceState({
    ...fin,
    transactions: [
      {
        id: txId,
        title: payload.title.trim(),
        amount: payload.amount,
        currency: payload.currency,
        type: payload.type,
        category: payload.category,
        date: block.date,
        note: `Desde Dump: "${block.text.slice(0, 80)}"`,
        sourceType: 'manual'
      },
      ...fin.transactions
    ]
  });

  return {
    id: `lnk-tx-${Date.now()}`,
    fromType: 'dump',
    fromId: block.id,
    toType: 'transaction',
    toId: txId,
    origin: 'manual',
    label: `${payload.type === 'income' ? '+' : '-'}${formatMoney(payload.amount, payload.currency)}`,
    createdAt: new Date().toISOString()
  };
};

export const linkBlockToNewBrainCard = (
  block: DumpBlock,
  column: BoardColumnId = 'planificar'
): EntityLink => {
  const brain = loadBrainState();
  const cardId = `bc-from-dump-${Date.now()}`;
  const cleanTitle = block.text.replace(/^[.\-x*\s]+/i, '').trim();

  saveBrainState({
    ...brain,
    cards: [
      {
        id: cardId,
        title: cleanTitle,
        column,
        area: inferBrainArea(cleanTitle),
        completed: false,
        createdAt: block.date
      },
      ...brain.cards
    ]
  });

  return {
    id: `lnk-card-${Date.now()}`,
    fromType: 'dump',
    fromId: block.id,
    toType: 'card',
    toId: cardId,
    origin: 'manual',
    label: `Tarjeta (${column})`,
    createdAt: new Date().toISOString()
  };
};

export const linkBlockToNewNote = (block: DumpBlock): EntityLink => {
  const brain = loadBrainState();
  const noteId = `note-from-dump-${Date.now()}`;
  const cleanTitle = block.text.replace(/^[.\-x*\s]+/i, '').slice(0, 50);

  saveBrainState({
    ...brain,
    notes: [
      {
        id: noteId,
        title: cleanTitle || 'Nota desde Dump',
        content: block.text,
        area: inferBrainArea(block.text),
        pinned: false,
        updatedAt: block.date
      },
      ...brain.notes
    ]
  });

  return {
    id: `lnk-note-${Date.now()}`,
    fromType: 'dump',
    fromId: block.id,
    toType: 'note',
    toId: noteId,
    origin: 'manual',
    label: 'Nota guardada',
    createdAt: new Date().toISOString()
  };
};
