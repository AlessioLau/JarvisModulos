import React, { useState, useMemo } from 'react';
import { EntityType, JarvisTopic, KnowledgeState } from '../knowledge/types';
import { resolveContextBundle } from '../knowledge/engine';
import { formatMoney } from '../../ModuloFinanzas/src/utils/currency';
import { getSavedRecords } from '../../ModuloCalendario/src/utils/storage';
import { loadFinanceState } from '../../ModuloFinanzas/src/utils/storage';
import { loadBrainState } from '../../ModuloCerebro/src/utils/storage';
import { loadFarm3DState } from '../../Modulo3D/src/storage';
import { HubModule } from './LobbyHome';
import {
  X,
  Link2,
  Hash,
  MessageSquareText,
  CalendarCheck,
  Wallet,
  Layers,
  Cpu,
  BookMarked,
  ArrowUpRight,
  Search,
  CheckCircle2,
  Circle,
  Plus
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export interface ContextFocus {
  type: EntityType;
  id: string;
  title?: string;
}

interface ContextBacklinksDrawerProps {
  isOpen: boolean;
  focus: ContextFocus | null;
  state: KnowledgeState;
  onClose: () => void;
  onSelectFocus: (next: ContextFocus) => void;
  onNavigateModule: (mod: HubModule) => void;
  onManualLinkTopic?: (blockId: string, topicId: string) => void;
}

export const ContextBacklinksDrawer: React.FC<ContextBacklinksDrawerProps> = ({
  isOpen,
  focus,
  state,
  onClose,
  onSelectFocus,
  onNavigateModule,
  onManualLinkTopic
}) => {
  const [explorerQuery, setExplorerQuery] = useState('');

  const bundle = useMemo(() => {
    if (!focus) return null;
    return resolveContextBundle(focus.type, focus.id, state, focus.title);
  }, [focus, state]);

  // Global Entity Explorer (when opened without a specific focus, or when searching)
  const explorerItems = useMemo(() => {
    const q = explorerQuery.trim().toLowerCase();
    const list: { type: EntityType; id: string; title: string; badge: string; color: string }[] = [];

    // Topics first
    for (const t of state.topics) {
      if (!q || t.name.toLowerCase().includes(q) || t.aliases.some((a) => a.toLowerCase().includes(q))) {
        list.push({
          type: 'topic',
          id: t.id,
          title: t.name,
          badge: `Tema (${t.kind})`,
          color: t.colorHex
        });
      }
    }

    if (q.length >= 2) {
      // Calendar tasks
      const records = getSavedRecords();
      for (const [d, rec] of Object.entries(records)) {
        for (const task of rec.tasks) {
          if (task.title.toLowerCase().includes(q)) {
            list.push({
              type: 'task',
              id: task.id,
              title: task.title,
              badge: `Tarea • ${d}`,
              color: '#22d3ee'
            });
          }
        }
      }

      // Finance transactions
      const fin = loadFinanceState();
      for (const tx of fin.transactions) {
        if (tx.title.toLowerCase().includes(q)) {
          list.push({
            type: 'transaction',
            id: tx.id,
            title: tx.title,
            badge: `Finanzas • ${formatMoney(tx.amount, tx.currency)}`,
            color: '#10b981'
          });
        }
      }

      // Brain cards, orders & notes
      const brain = loadBrainState();
      for (const c of brain.cards) {
        if (c.title.toLowerCase().includes(q)) {
          list.push({
            type: 'card',
            id: c.id,
            title: c.title,
            badge: `Cerebro • ${c.column}`,
            color: '#a855f7'
          });
        }
      }
      const farm3d = loadFarm3DState();
      for (const o of farm3d.orders3d) {
        if (o.client.toLowerCase().includes(q) || o.title.toLowerCase().includes(q)) {
          list.push({
            type: 'order3d',
            id: o.id,
            title: `${o.client}: ${o.title}`,
            badge: `Pedido 3D`,
            color: '#f97316'
          });
        }
      }
      for (const n of brain.notes) {
        if (n.title.toLowerCase().includes(q)) {
          list.push({
            type: 'note',
            id: n.id,
            title: n.title,
            badge: `Nota`,
            color: '#38bdf8'
          });
        }
      }
    }

    return list.slice(0, 30);
  }, [explorerQuery, state.topics]);

  if (!isOpen) return null;

  const totalConnections = bundle
    ? bundle.dumpMentions.length +
      bundle.tasks.length +
      bundle.cards.length +
      bundle.transactions.length +
      bundle.orders3d.length +
      bundle.printers.length +
      bundle.notes.length
    : 0;

  // Topics NOT yet linked to this dump block (for manual tagging inside drawer)
  const unlinkedTopics: JarvisTopic[] =
    bundle && bundle.targetType === 'dump'
      ? state.topics.filter((t) => !bundle.relatedTopics.some((rt) => rt.id === t.id))
      : [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-xl bg-slate-950 border-l-2 border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border-2"
              style={{
                backgroundColor: `${bundle?.colorHex || '#22d3ee'}20`,
                borderColor: `${bundle?.colorHex || '#22d3ee'}70`,
                color: bundle?.colorHex || '#22d3ee'
              }}
            >
              {bundle?.targetType === 'topic' ? (
                <Hash className="w-5 h-5" />
              ) : (
                <Link2 className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-400 block">
                {bundle
                  ? `Backlinks & Contexto • ${totalConnections} conexiones`
                  : 'Explorador de Conexiones Jarvis'}
              </span>
              <h3 className="font-black text-sm sm:text-base text-white truncate">
                {bundle ? bundle.title : 'Elegí un Tema, Tarea, Gasto o Pedido'}
              </h3>
              {bundle?.subtitle && (
                <p className="text-[11px] text-slate-400 truncate font-semibold">
                  {bundle.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {bundle && (
              <button
                type="button"
                onClick={() => onSelectFocus({ type: 'topic', id: '' })}
                className="text-[11px] font-extrabold px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                Explorar
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* If no active valid target, show Explorer Search */}
          {!bundle || (bundle.targetType === 'topic' && !bundle.targetId) ? (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={explorerQuery}
                  onChange={(e) => setExplorerQuery(e.target.value)}
                  placeholder="Buscá un tema, tarea, gasto, cliente o nota para ver dónde se mencionó..."
                  className="w-full bg-slate-900 border-2 border-slate-800 focus:border-cyan-400 rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm font-bold text-white outline-none"
                />
              </div>

              <div className="space-y-2">
                {explorerItems.map((item) => (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    onClick={() =>
                      onSelectFocus({ type: item.type, id: item.id, title: item.title })
                    }
                    className="w-full text-left bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-3 flex items-center justify-between gap-2 transition-all"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="min-w-0">
                        <span className="font-extrabold text-sm text-white block truncate">
                          {item.title}
                        </span>
                        <span className="text-[11px] font-bold text-slate-400">{item.badge}</span>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Related Topics chips + manual add */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {bundle.relatedTopics.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectFocus({ type: 'topic', id: t.id, title: t.name })}
                      className="text-xs font-black px-2.5 py-1 rounded-xl border transition-all hover:scale-105"
                      style={{
                        backgroundColor: `${t.colorHex}20`,
                        borderColor: `${t.colorHex}70`,
                        color: t.colorHex
                      }}
                    >
                      #{t.name}
                    </button>
                  ))}
                </div>

                {/* Manual Topic Linking when viewing a Dump block */}
                {bundle.targetType === 'dump' && onManualLinkTopic && unlinkedTopics.length > 0 && (
                  <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-2.5">
                    <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">
                      Vincular otro tema manualmente a este bloque:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {unlinkedTopics.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onManualLinkTopic(bundle.targetId, t.id)}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-0.5"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Financial rollup if there are matching transactions */}
              {bundle.transactions.length > 0 && (
                <div className="bg-emerald-950/30 border border-emerald-700/50 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-emerald-300 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4" />
                    <span>Impacto financiero acumulado</span>
                  </span>
                  <div className="font-mono font-black text-right">
                    {bundle.financeSummaryArs !== 0 && (
                      <span
                        className={
                          bundle.financeSummaryArs >= 0 ? 'text-emerald-300' : 'text-rose-300'
                        }
                      >
                        {formatMoney(bundle.financeSummaryArs, 'ARS')}
                      </span>
                    )}
                    {bundle.financeSummaryUsd !== 0 && (
                      <span className="ml-2 text-cyan-300">
                        {formatMoney(bundle.financeSummaryUsd, 'USD')}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 1. MENCIONES EN EL DUMP */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <MessageSquareText className="w-4 h-4" />
                    <span>Menciones en el Dump ({bundle.dumpMentions.length})</span>
                  </h4>
                </div>

                {bundle.dumpMentions.length === 0 ? (
                  <p className="text-xs text-slate-500 font-semibold italic">
                    Aún no hay bloques del Dump mencionando esto.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bundle.dumpMentions.map((blk) => (
                      <div
                        key={blk.id}
                        className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                          <span className="capitalize font-bold text-cyan-400">
                            {format(parseISO(blk.date), "EEE d MMM yyyy", { locale: es })} •{' '}
                            {blk.createdAt.slice(11, 16)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            {blk.linkOrigin === 'direct' ? '🔗 Vínculo directo' : '# Por tema'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-100 font-semibold leading-relaxed whitespace-pre-wrap">
                          {blk.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 2. TAREAS EN CALENDARIO */}
              {bundle.tasks.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <CalendarCheck className="w-4 h-4" />
                      <span>Tareas en Calendario ({bundle.tasks.length})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateModule('calendario');
                        onClose();
                      }}
                      className="text-[11px] font-bold text-cyan-400 hover:underline"
                    >
                      Ir a Rutina →
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {bundle.tasks.map((t) => (
                      <div
                        key={`${t.id}-${t.date}`}
                        className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {t.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span
                            className={`font-bold truncate ${
                              t.completed ? 'line-through text-slate-500' : 'text-slate-100'
                            }`}
                          >
                            {t.title}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {t.date}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 3. TARJETAS EN CEREBRO */}
              {bundle.cards.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                      <Layers className="w-4 h-4" />
                      <span>Tarjetas en Cerebro ({bundle.cards.length})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateModule('cerebro');
                        onClose();
                      }}
                      className="text-[11px] font-bold text-purple-400 hover:underline"
                    >
                      Ir a Cerebro →
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {bundle.cards.map((c) => (
                      <div
                        key={c.id}
                        className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-slate-100 truncate">{c.title}</span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 shrink-0">
                          {c.badge}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. MOVIMIENTOS EN FINANZAS */}
              {bundle.transactions.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Wallet className="w-4 h-4" />
                      <span>Finanzas ({bundle.transactions.length})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateModule('finanzas');
                        onClose();
                      }}
                      className="text-[11px] font-bold text-emerald-400 hover:underline"
                    >
                      Ir a Finanzas →
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {bundle.transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-slate-100 block truncate">{tx.title}</span>
                          <span className="text-[10px] text-slate-500 font-mono">{tx.date}</span>
                        </div>
                        <span
                          className={`font-mono font-black shrink-0 ${
                            tx.badge === 'Ingreso' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {tx.amountText}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 5. GRANJA 3D & NOTAS */}
              {(bundle.orders3d.length > 0 || bundle.printers.length > 0 || bundle.notes.length > 0) && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-orange-300 flex items-center gap-1.5">
                      <Cpu className="w-4 h-4" />
                      <span>3D & Notas ({bundle.orders3d.length + bundle.printers.length + bundle.notes.length})</span>
                    </h4>
                    {(bundle.orders3d.length > 0 || bundle.printers.length > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateModule('farm3d');
                          onClose();
                        }}
                        className="text-[11px] font-bold text-orange-400 hover:underline"
                      >
                        Ir a 3D →
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {bundle.printers.map((p) => (
                      <div
                        key={p.id}
                        className="bg-slate-900/80 border border-orange-800/50 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-white block truncate">🖨️ {p.title}</span>
                          {p.subtitle && (
                            <span className="text-[11px] text-slate-400 block truncate">
                              {p.subtitle}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-orange-950 text-orange-300 shrink-0">
                          {p.badge}
                        </span>
                      </div>
                    ))}
                    {bundle.orders3d.map((o) => (
                      <div
                        key={o.id}
                        className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-slate-100 truncate">📦 {o.title}</span>
                        <span className="text-[10px] font-mono text-orange-300 shrink-0">
                          {o.badge}
                        </span>
                      </div>
                    ))}
                    {bundle.notes.map((n) => (
                      <div
                        key={n.id}
                        className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex items-start gap-2 text-xs"
                      >
                        <BookMarked className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-100 block truncate">{n.title}</span>
                          {n.subtitle && (
                            <span className="text-[11px] text-slate-400 block truncate">
                              {n.subtitle}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {totalConnections === 0 && (
                <div className="text-center py-8 border-2 border-dashed border-slate-800 rounded-2xl text-xs font-bold text-slate-500">
                  Todavía no se encontraron menciones cruzadas para este elemento.
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
