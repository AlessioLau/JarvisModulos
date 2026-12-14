import React, { useState, useMemo, useRef } from 'react';
import { DumpBlock, JarvisTopic, KnowledgeState } from '../knowledge/types';
import { detectTopicsInText, getEntityLinksForBlock, getTopicsForBlock } from '../knowledge/engine';
import { ContextFocus } from './ContextBacklinksDrawer';
import {
  Zap,
  Plus,
  Hash,
  Search,
  CornerDownRight,
  CalendarCheck,
  Wallet,
  Layers,
  BookMarked,
  Link2,
  Pencil,
  Trash2,
  Check,
  X,
  FileText,
  Sparkles,
  NotebookPen,
  Save
} from 'lucide-react';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface DumpStreamViewProps {
  state: KnowledgeState;
  onAddSingleBlock: (text: string, nestUnderLast: boolean) => void;
  onAddBulkBlocks: (rawMultiline: string) => void;
  onReplaceTodayBlocks: (rawMultiline: string) => void;
  onUpdateBlockText: (blockId: string, nextText: string) => void;
  onDeleteBlock: (blockId: string) => void;
  onConvertToTask: (block: DumpBlock) => void;
  onOpenConvertExpense: (block: DumpBlock) => void;
  onConvertToCard: (block: DumpBlock) => void;
  onConvertToNote: (block: DumpBlock) => void;
  onOpenContext: (focus: ContextFocus) => void;
  onOpenNewTopic: () => void;
  onEditTopic: (topic: JarvisTopic) => void;
}

export const DumpStreamView: React.FC<DumpStreamViewProps> = ({
  state,
  onAddSingleBlock,
  onAddBulkBlocks,
  onReplaceTodayBlocks,
  onUpdateBlockText,
  onDeleteBlock,
  onConvertToTask,
  onOpenConvertExpense,
  onConvertToCard,
  onConvertToNote,
  onOpenContext,
  onOpenNewTopic,
  onEditTopic
}) => {
  const [viewMode, setViewMode] = useState<'blocks' | 'notepad'>('blocks');
  const [draft, setDraft] = useState('');
  const [nestUnderLast, setNestUnderLast] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [notepadText, setNotepadText] = useState('');
  const [notepadDirty, setNotepadDirty] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const openNotepadMode = () => {
    const todayBlocks = state.blocks
      .filter((b) => b.date === todayStr)
      .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    const joined = todayBlocks.map((b) => (b.parentId ? `  ${b.text}` : b.text)).join('\n');
    setNotepadText(joined);
    setNotepadDirty(false);
    setViewMode('notepad');
  };

  const handleSyncNotepad = (switchToBlocks = false) => {
    onReplaceTodayBlocks(notepadText);
    setNotepadDirty(false);
    showToast('✓ Bloc Libre sincronizado en bloques y conectado por temas 🔗');
    if (switchToBlocks) {
      setViewMode('blocks');
    }
  };

  const notepadDetectedTopics = useMemo(() => {
    if (viewMode !== 'notepad' || !notepadText.trim()) return [];
    return detectTopicsInText(notepadText, state.topics);
  }, [viewMode, notepadText, state.topics]);

  const notepadLineCount = useMemo(
    () => notepadText.split(/\r?\n/).filter((l) => l.trim().length > 0).length,
    [notepadText]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  // Detect trailing #token or @token for autocomplete
  const activeMentionToken = useMemo(() => {
    const match = draft.match(/(?:^|\s)([#@])([a-zA-Z0-9áéíóúñÁÉÍÓÚÑ_-]*)$/);
    if (!match) return null;
    return { trigger: match[1], query: match[2].toLowerCase() };
  }, [draft]);

  const autocompleteTopics = useMemo(() => {
    if (!activeMentionToken) return [];
    const q = activeMentionToken.query;
    return state.topics
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.slug.toLowerCase().includes(q) ||
          t.aliases.some((a) => a.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [activeMentionToken, state.topics]);

  const applyAutocomplete = (topic: JarvisTopic) => {
    if (!activeMentionToken) return;
    const prefix = topic.kind === 'cliente' || topic.kind === 'persona' ? '@' : '#';
    const replaced = draft.replace(
      /([#@][a-zA-Z0-9áéíóúñÁÉÍÓÚÑ_-]*)$/,
      `${prefix}${topic.slug} `
    );
    setDraft(replaced);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (bulkMode) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!draft.trim()) return;
      onAddSingleBlock(draft.trim(), nestUnderLast);
      setDraft('');
      setNestUnderLast(false);
    } else if (e.key === 'Tab' && !draft.trim()) {
      e.preventDefault();
      setNestUnderLast((v) => !v);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    if (bulkMode) {
      onAddBulkBlocks(draft);
      setDraft('');
      setBulkMode(false);
      showToast('✓ Bloques importados y auto-linkeados');
    } else {
      onAddSingleBlock(draft.trim(), nestUnderLast);
      setDraft('');
      setNestUnderLast(false);
    }
  };

  // Topic mention counts
  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of state.links) {
      if (l.fromType === 'dump' && l.toType === 'topic') {
        counts[l.toId] = (counts[l.toId] || 0) + 1;
      }
    }
    return counts;
  }, [state.links]);

  // Filter & group blocks by date descending
  const groupedByDate = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = state.blocks.filter((b) => {
      if (!q) return true;
      if (b.text.toLowerCase().includes(q)) return true;
      const topics = getTopicsForBlock(b.id, state);
      return topics.some((t) => t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q));
    });

    const groups = new Map<string, DumpBlock[]>();
    for (const blk of filtered) {
      const list = groups.get(blk.date) || [];
      list.push(blk);
      groups.set(blk.date, list);
    }

    return Array.from(groups.entries())
      .sort(([dA], [dB]) => dB.localeCompare(dA))
      .map(([date, blocks]) => ({
        date,
        blocks: [...blocks].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
      }));
  }, [state, searchQuery]);

  const formatDateHeader = (dateStr: string) => {
    const d = parseISO(dateStr);
    if (isToday(d)) return `Hoy • ${format(d, "EEEE d 'de' MMMM", { locale: es })}`;
    if (isYesterday(d)) return `Ayer • ${format(d, "EEEE d 'de' MMMM", { locale: es })}`;
    return format(d, "EEEE d 'de' MMMM yyyy", { locale: es });
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col gap-5 animate-fadeIn">
      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-emerald-950/95 border-2 border-emerald-400 text-emerald-200 px-4 py-2 rounded-2xl text-xs font-black shadow-2xl animate-fadeIn">
          {toast}
        </div>
      )}

      {/* 1. ZERO-FRICTION CAPTURE BOX / FREE NOTEPAD SWITCHER */}
      <section className="bg-slate-900/95 border-2 border-cyan-500/40 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 flex items-center justify-center">
              {viewMode === 'notepad' ? (
                <NotebookPen className="w-5 h-5" />
              ) : (
                <Zap className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-black text-sm sm:text-base text-white leading-tight">
                {viewMode === 'notepad'
                  ? 'Modo Bloc Libre (Hoy)'
                  : 'Dump por Bloques (Captura Libre)'}
              </h2>
              <p className="text-[11px] text-slate-400 font-semibold">
                {viewMode === 'notepad'
                  ? 'Escribí de corrido como en el Bloc de notas • Tab indenta sub-ítems • Ctrl+S sincroniza'
                  : bulkMode
                  ? 'Modo multilínea: cada Enter crea un registro nuevo y líneas indentadas se anidan'
                  : 'Enter = nuevo registro • Shift+Enter = salto interno • Usá # o @ para etiquetar'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Primary Mode Toggle: Bloques vs Bloc Libre */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  if (viewMode === 'notepad' && notepadDirty) {
                    handleSyncNotepad(true);
                  } else {
                    setViewMode('blocks');
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 transition-all ${
                  viewMode === 'blocks'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3 h-3" />
                <span>Bloques</span>
              </button>
              <button
                type="button"
                onClick={openNotepadMode}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 transition-all ${
                  viewMode === 'notepad'
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <NotebookPen className="w-3 h-3" />
                <span>Bloc Libre</span>
              </button>
            </div>

            {viewMode === 'blocks' && (
              <button
                type="button"
                onClick={() => setBulkMode((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition-all flex items-center gap-1.5 ${
                  bulkMode
                    ? 'bg-purple-500/20 text-purple-200 border-purple-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-cyan-400'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{bulkMode ? '1 línea' : 'Pegar lote'}</span>
              </button>
            )}
          </div>
        </div>

        {viewMode === 'notepad' ? (
          <div className="flex flex-col gap-3">
            <textarea
              value={notepadText}
              onChange={(e) => {
                setNotepadText(e.target.value);
                setNotepadDirty(true);
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  handleSyncNotepad(false);
                } else if (e.key === 'Tab') {
                  e.preventDefault();
                  const target = e.currentTarget;
                  const start = target.selectionStart;
                  const end = target.selectionEnd;
                  const next =
                    notepadText.substring(0, start) + '  ' + notepadText.substring(end);
                  setNotepadText(next);
                  setNotepadDirty(true);
                  requestAnimationFrame(() => {
                    target.selectionStart = target.selectionEnd = start + 2;
                  });
                }
              }}
              rows={13}
              placeholder={
                'Tirate todo lo que tenés en la cabeza acá...\n\nEjemplo:\n- Hoy 4hs estudio AM1\n  repasar derivadas e integrales\n- Compre PLA negro 22k para @Lobsan\n- Revisar login autogestion con @Thiago en #Sendbox'
              }
              className="w-full bg-slate-950 border-2 border-indigo-500/40 focus:border-indigo-400 rounded-2xl p-4 text-xs sm:text-sm font-mono text-slate-100 placeholder:text-slate-600 outline-none resize-y leading-relaxed"
            />

            {notepadDetectedTopics.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2">
                <span className="text-[10px] font-black uppercase text-slate-500">
                  Temas detectados en vivo:
                </span>
                {notepadDetectedTopics.map((t) => (
                  <span
                    key={t.id}
                    className="text-[10px] font-black px-2 py-0.5 rounded-lg border"
                    style={{
                      backgroundColor: `${t.colorHex}18`,
                      borderColor: `${t.colorHex}60`,
                      color: t.colorHex
                    }}
                  >
                    {t.kind === 'cliente' || t.kind === 'persona' ? '@' : '#'}
                    {t.name}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400">
                {notepadLineCount} {notepadLineCount === 1 ? 'línea' : 'líneas'} de hoy
                {notepadDirty ? (
                  <span className="text-amber-400 ml-2">• Sin sincronizar</span>
                ) : (
                  <span className="text-emerald-400 ml-2">• Sincronizado ✓</span>
                )}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSyncNotepad(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-black text-slate-100 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Guardar (Ctrl+S)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSyncNotepad(true)}
                  className="duo-btn-cyan text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sincronizar y ver Bloques</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <div className="relative">
            {nestUnderLast && !bulkMode && (
              <div className="flex items-center gap-1 text-[10px] font-black text-cyan-400 mb-1 pl-1">
                <CornerDownRight className="w-3.5 h-3.5" />
                <span>Se guardará anidado como sub-bloque del registro anterior</span>
                <button
                  type="button"
                  onClick={() => setNestUnderLast(false)}
                  className="text-slate-400 hover:text-white ml-1"
                >
                  (cancelar)
                </button>
              </div>
            )}

            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={bulkMode ? 6 : 2}
              placeholder={
                bulkMode
                  ? 'Pegá varias líneas de tu bloc de notas...\nCompre boquilla Hi 20k\nReunion Sendbox con Thiago\n  Revisar login autogestion bultos'
                  : 'Escribí lo que tengas en la cabeza y tocá Enter... (ej: Compre filamento 25k para @Lobsan en #Hi)'
              }
              className="w-full bg-slate-950 border-2 border-slate-800 focus:border-cyan-400 rounded-2xl p-3 text-xs sm:text-sm font-semibold text-white placeholder:text-slate-600 outline-none resize-y leading-relaxed"
            />
          </div>

          {/* Live # / @ Autocomplete bar */}
          {autocompleteTopics.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap bg-slate-950/90 border border-slate-800 rounded-xl p-2">
              <span className="text-[10px] font-black text-slate-500 uppercase px-1">
                Autocompletar:
              </span>
              {autocompleteTopics.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyAutocomplete(t)}
                  className="text-xs font-black px-2.5 py-1 rounded-lg border transition-transform hover:scale-105"
                  style={{
                    backgroundColor: `${t.colorHex}20`,
                    borderColor: `${t.colorHex}70`,
                    color: t.colorHex
                  }}
                >
                  {t.kind === 'cliente' || t.kind === 'persona' ? '@' : '#'}
                  {t.name}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap">
            {!bulkMode ? (
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={nestUnderLast}
                  onChange={(e) => setNestUnderLast(e.target.checked)}
                  className="w-3.5 h-3.5 accent-cyan-500 rounded"
                />
                <span>Anidar bajo el último bloque (o tecla Tab)</span>
              </label>
            ) : (
              <span className="text-[11px] font-bold text-purple-300">
                ✨ Detecta temas automáticamente en cada línea
              </span>
            )}

            <button
              type="submit"
              disabled={!draft.trim()}
              className="duo-btn-cyan disabled:opacity-40 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{bulkMode ? 'Importar bloques' : 'Guardar bloque (Enter)'}</span>
            </button>
          </div>
        </form>
        )}
      </section>

      {/* 2. TOPICS / ENTITIES EXPLORER STRIP */}
      <section className="bg-slate-900/75 border border-slate-800 rounded-3xl p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
              Temas & Entidades Conectadas
            </h3>
            <span className="text-[10px] font-bold text-slate-400">
              (tocá cualquiera para ver TODAS sus menciones, tareas y gastos)
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenNewTopic}
            className="text-[11px] font-black text-cyan-300 bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-700/60 px-2.5 py-1 rounded-xl flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span>Nuevo Tema</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {state.topics.map((t) => {
            const count = topicCounts[t.id] || 0;
            return (
              <div key={t.id} className="inline-flex items-center group">
                <button
                  type="button"
                  onClick={() => onOpenContext({ type: 'topic', id: t.id, title: t.name })}
                  className="px-2.5 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 transition-all hover:scale-[1.03] active:scale-95"
                  style={{
                    backgroundColor: `${t.colorHex}18`,
                    borderColor: `${t.colorHex}65`,
                    color: t.colorHex
                  }}
                >
                  <span>
                    {t.kind === 'cliente' || t.kind === 'persona' ? '@' : '#'}
                    {t.name}
                  </span>
                  {count > 0 && (
                    <span className="text-[10px] font-mono bg-slate-950/70 px-1.5 rounded-md text-slate-200">
                      {count}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onEditTopic(t)}
                  className="opacity-0 group-hover:opacity-100 -ml-1 p-1 text-slate-500 hover:text-white transition-opacity"
                  title="Editar alias del tema"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. STREAM FILTER */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filtrar bloques del Dump por texto o tema..."
          className="w-full bg-slate-900/80 border-2 border-slate-800 focus:border-cyan-400 rounded-2xl pl-10 pr-4 py-2 text-xs font-bold text-slate-100 placeholder:text-slate-500 outline-none"
        />
      </div>

      {/* 4. CHRONOLOGICAL DUMP BLOCKS STREAM */}
      <section className="space-y-5">
        {groupedByDate.length === 0 ? (
          <div className="text-center py-10 border-2 border-dashed border-slate-800 rounded-3xl text-xs font-bold text-slate-500">
            No hay bloques en el Dump que coincidan con tu búsqueda.
          </div>
        ) : (
          groupedByDate.map(({ date, blocks }) => (
            <div key={date} className="space-y-2.5">
              <div className="flex items-center gap-2 px-1">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 capitalize">
                  {formatDateHeader(date)}
                </h3>
                <span className="text-[10px] font-mono font-bold text-slate-500">
                  ({blocks.length} {blocks.length === 1 ? 'registro' : 'registros'})
                </span>
              </div>

              <div className="space-y-2">
                {blocks.map((blk) => {
                  const topics = getTopicsForBlock(blk.id, state);
                  const entityLinks = getEntityLinksForBlock(blk.id, state);
                  const isEditing = editingBlockId === blk.id;
                  const isNested = Boolean(blk.parentId);

                  return (
                    <div
                      key={blk.id}
                      className={`duo-card group p-3.5 bg-slate-900/90 flex flex-col gap-2 ${
                        isNested ? 'ml-6 sm:ml-10 border-l-4 border-l-cyan-500/60' : ''
                      }`}
                    >
                      {/* Top row: timestamp + text */}
                      <div className="flex items-start gap-2.5">
                        <span className="text-[10px] font-mono font-bold text-slate-500 mt-1 shrink-0">
                          {blk.createdAt.slice(11, 16)}
                        </span>

                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <div className="flex flex-col gap-2">
                              <textarea
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                rows={2}
                                autoFocus
                                className="w-full bg-slate-950 border-2 border-cyan-400 rounded-xl p-2 text-xs text-white font-semibold outline-none"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (editingText.trim()) {
                                      onUpdateBlockText(blk.id, editingText.trim());
                                    }
                                    setEditingBlockId(null);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-black flex items-center gap-1"
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                  <span>Guardar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingBlockId(null)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold flex items-center gap-1"
                                >
                                  <X className="w-3 h-3" />
                                  <span>Cancelar</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p
                              onClick={() =>
                                onOpenContext({ type: 'dump', id: blk.id, title: blk.text })
                              }
                              className="text-xs sm:text-sm text-slate-100 font-semibold leading-relaxed whitespace-pre-wrap cursor-pointer hover:text-cyan-200 transition-colors"
                              title="Clic para abrir el panel de menciones y conexiones"
                            >
                              {blk.text}
                            </p>
                          )}

                          {/* Auto/Manual Topic Chips + Direct Entity Link Badges */}
                          {(topics.length > 0 || entityLinks.length > 0) && (
                            <div className="flex items-center gap-1.5 flex-wrap mt-2">
                              {topics.map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() =>
                                    onOpenContext({ type: 'topic', id: t.id, title: t.name })
                                  }
                                  className="text-[10px] font-black px-2 py-0.5 rounded-lg border transition-transform hover:scale-105"
                                  style={{
                                    backgroundColor: `${t.colorHex}18`,
                                    borderColor: `${t.colorHex}60`,
                                    color: t.colorHex
                                  }}
                                >
                                  {t.kind === 'cliente' || t.kind === 'persona' ? '@' : '#'}
                                  {t.name}
                                </button>
                              ))}

                              {entityLinks.map((lnk) => (
                                <button
                                  key={lnk.id}
                                  type="button"
                                  onClick={() =>
                                    onOpenContext({
                                      type: lnk.toType,
                                      id: lnk.toId,
                                      title: lnk.label || blk.text
                                    })
                                  }
                                  className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 flex items-center gap-1 hover:border-emerald-400"
                                >
                                  <Link2 className="w-2.5 h-2.5" />
                                  <span>{lnk.label || lnk.toType}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Micro-action Bar: Convert or Link without destroying the Dump! */}
                      {!isEditing && (
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-800/70">
                          <div className="flex items-center gap-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                onConvertToTask(blk);
                                showToast('✓ Tarea creada en Calendario (hoy) y vinculada 🔗');
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-cyan-950 text-slate-300 hover:text-cyan-300 border border-slate-700/80 text-[10px] font-extrabold flex items-center gap-1"
                            >
                              <CalendarCheck className="w-3 h-3 text-cyan-400" />
                              <span>+ Tarea</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onOpenConvertExpense(blk)}
                              className="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-emerald-950 text-slate-300 hover:text-emerald-300 border border-slate-700/80 text-[10px] font-extrabold flex items-center gap-1"
                            >
                              <Wallet className="w-3 h-3 text-emerald-400" />
                              <span>+ Gasto</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onConvertToCard(blk);
                                showToast('✓ Tarjeta creada en Cerebro y vinculada 🔗');
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-purple-950 text-slate-300 hover:text-purple-300 border border-slate-700/80 text-[10px] font-extrabold flex items-center gap-1"
                            >
                              <Layers className="w-3 h-3 text-purple-400" />
                              <span>+ Tarjeta</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onConvertToNote(blk);
                                showToast('✓ Nota guardada en Cerebro y vinculada 🔗');
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-sky-950 text-slate-300 hover:text-sky-300 border border-slate-700/80 text-[10px] font-extrabold flex items-center gap-1"
                            >
                              <BookMarked className="w-3 h-3 text-sky-400" />
                              <span>+ Nota</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onOpenContext({ type: 'dump', id: blk.id, title: blk.text })
                              }
                              className="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-indigo-950 text-indigo-300 border border-indigo-800/60 text-[10px] font-extrabold flex items-center gap-1"
                            >
                              <Link2 className="w-3 h-3" />
                              <span>Menciones / Tema</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBlockId(blk.id);
                                setEditingText(blk.text);
                              }}
                              className="p-1 text-slate-500 hover:text-cyan-400 rounded-lg"
                              title="Editar bloque"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBlock(blk.id)}
                              className="p-1 text-slate-500 hover:text-rose-400 rounded-lg"
                              title="Eliminar bloque"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
