import { Subtask, Task, TaskArea, TaskCategory } from '../types';

const detectArea = (text: string): TaskArea | undefined => {
  const low = text.toLowerCase();
  if (
    /\b(send|sendbox|bfg|coopta|autogestion|autogestión|sitrack|paycloud|webhook|webhooks|api|ticket|tickets|guia|guías|oblea|bulto|picking|facturas?|erp|arba|bagues|sql|thiago|maty|mati|ana|richard)\b/.test(
      low
    )
  ) {
    return 'send';
  }
  if (
    /\b(3d|imprimir|impresora|impresoras|boquilla|filamento|pla|modelar|modelo|reloj|relojes|busto|vasos?|llaveros?|lobsan|cindy|fiore|catan|ender|kobra|hi)\b/.test(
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

const iconForArea = (area?: TaskArea): string => {
  switch (area) {
    case 'send':
      return 'code';
    case '3d':
      return 'sparkles';
    case 'facu':
      return 'book';
    case 'proyectos':
      return 'laptop';
    case 'salud':
      return 'dumbbell';
    default:
      return 'check-circle';
  }
};

export interface DumpParseResult {
  tasks: Task[];
  remainingNote: string;
}

/**
 * Parses lines written in the user's dump notation:
 *   .Tarea pendiente
 *   -Tarea pendiente
 *   x.Tarea hecha / x-Tarea hecha / x_Tarea hecha
 *   (Indented lines starting with . / - / x. right after a task become subtasks!)
 * Non-task lines (reflections, plain notes, URLs) stay cleanly in remainingNote.
 */
export const parseDumpToTasks = (
  rawText: string,
  targetCategory: TaskCategory = 'optional'
): DumpParseResult => {
  const lines = rawText.split(/\r?\n/);
  const extractedTasks: Task[] = [];
  const keptNoteLines: string[] = [];

  const taskLineRegex = /^([ \t]*)(x[.\-_]|X[.\-_]|\.|-\.|-)(\s*)(.+)$/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      keptNoteLines.push(line);
      continue;
    }

    // Ignore "Rutinario:" line so it doesn't get duplicated as a task
    if (/^rutinario\s*:/i.test(trimmed)) {
      keptNoteLines.push(line);
      continue;
    }

    const match = line.match(taskLineRegex);
    if (!match) {
      keptNoteLines.push(line);
      continue;
    }

    const [, indent, prefix, , contentRaw] = match;
    const content = contentRaw.trim();
    if (!content) continue;

    const isDone = prefix.toLowerCase().startsWith('x');
    const isIndented = indent.length >= 2 || indent.includes('\t');

    // If indented and we already have a parent task, attach as subtask
    if (isIndented && extractedTasks.length > 0) {
      const parent = extractedTasks[extractedTasks.length - 1];
      const sub: Subtask = {
        id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        text: content,
        done: isDone
      };
      parent.subtasks = [...(parent.subtasks || []), sub];
      continue;
    }

    const area = detectArea(content);
    const task: Task = {
      id: `dump-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: content,
      category: targetCategory,
      completed: isDone,
      icon: iconForArea(area),
      isOneOff: true,
      area
    };

    extractedTasks.push(task);
  }

  // Collapse excess blank lines in remaining note
  const cleanedNote = keptNoteLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    tasks: extractedTasks,
    remainingNote: cleanedNote
  };
};
