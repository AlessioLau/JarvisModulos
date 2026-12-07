import { BoardColumnId, BrainArea, BrainCard, SubItem } from '../types';
import { format } from 'date-fns';

const detectArea = (text: string): BrainArea => {
  const low = text.toLowerCase();
  if (
    /\b(send|sendbox|bfg|coopta|autogestion|autogestión|sitrack|paycloud|webhook|webhooks|api|ticket|tickets|guia|guías|oblea|bulto|picking|facturas?|erp|arba|bagues|sql|thiago|maty|mati|ana|richard)\b/.test(
      low
    )
  ) {
    return 'send';
  }
  if (
    /\b(3d|imprimir|impresora|impresoras|boquilla|filamento|pla|modelar|modelo|reloj|relojes|busto|vasos?|llaveros?|lobsan|cindy|fiore|catan|ender|kobra|hi|messi|ak2n)\b/.test(
      low
    )
  ) {
    return '3d';
  }
  if (
    /\b(facu|facultad|estudiar|estudio|am1|aco|bdd|backend|parcial|final|clase|clases|filminas|materia)\b/.test(
      low
    )
  ) {
    return 'facu';
  }
  if (
    /\b(jarvis|heladeria|heladería|vps|hostinger|olua|react|web|pagina|página|telegram|supabase|vercel|proyecto|proyectos|facturador)\b/.test(
      low
    )
  ) {
    return 'proyectos';
  }
  if (
    /\b(gym|ejercicio|caminar|correr|fulbo|allende|turno|medico|médico|ecografia|vacuna|ozempic|sangre|creatina|nutricionista|salud)\b/.test(
      low
    )
  ) {
    return 'salud';
  }
  return 'personal';
};

const detectColumn = (text: string, fallback: BoardColumnId): BoardColumnId => {
  const low = text.toLowerCase();
  if (/\b(urgente|hoy|ya|error|roto|trabada|trabadas|desatascar|arreglar|reclamo)\b/.test(low)) {
    return 'urgente';
  }
  if (/\b(esperando|delegar|pasarle|pedir a|ana |thiago|maty|mati|juan|z )\b/.test(low)) {
    return 'delegar';
  }
  if (/\b(acordarse|recordar|cancelar|turno|pagar|monotributo|comprar|dividir)\b/.test(low)) {
    return 'recordatorio';
  }
  return fallback;
};

export interface ParsedDump {
  cards: BrainCard[];
  remainingText: string;
}

/**
 * Converts lines (either prefixed with . / - / x. OR plain bullet lines if parseAllLines=true)
 * into structured BrainCards with automatic Area & Column detection and indented subtasks.
 */
export const parseBrainDump = (
  rawText: string,
  defaultColumn: BoardColumnId = 'planificar',
  parseAllLines = false
): ParsedDump => {
  const lines = rawText.split(/\r?\n/);
  const cards: BrainCard[] = [];
  const keptLines: string[] = [];
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const prefixRegex = /^([ \t]*)(x[.\-_]|X[.\-_]|\.|-\.|-|\*)(\s*)(.+)$/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      keptLines.push(line);
      continue;
    }

    const match = line.match(prefixRegex);
    if (!match && !parseAllLines) {
      keptLines.push(line);
      continue;
    }

    const indent = match ? match[1] : line.match(/^([ \t]*)/)?.[1] || '';
    const prefix = match ? match[2] : '.';
    const content = (match ? match[4] : trimmed).trim();
    if (!content) continue;

    const isDone = prefix.toLowerCase().startsWith('x');
    const isIndented = indent.length >= 2 || indent.includes('\t');

    if (isIndented && cards.length > 0) {
      const parent = cards[cards.length - 1];
      const sub: SubItem = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: content,
        done: isDone
      };
      parent.subtasks = [...(parent.subtasks || []), sub];
      continue;
    }

    const area = detectArea(content);
    const column = detectColumn(content, defaultColumn);

    cards.push({
      id: `bc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: content,
      column,
      area,
      completed: isDone,
      createdAt: todayStr
    });
  }

  return {
    cards,
    remainingText: keptLines
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  };
};
