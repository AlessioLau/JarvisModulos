import React, { useState } from 'react';
import { FacuStatus, FacuSubject } from '../utils/hubExtrasStorage';
import { GraduationCap, Plus, Minus, Trash2, X, Calendar, CheckCircle2 } from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';

interface FacuModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: FacuSubject[];
  onUpdateSubjects: (next: FacuSubject[]) => void;
}

const STATUS_META: Record<FacuStatus, { label: string; badgeClass: string }> = {
  cursando: {
    label: 'Cursando',
    badgeClass: 'bg-sky-950 text-sky-300 border-sky-700/60'
  },
  final: {
    label: 'Para Final',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-700/60'
  },
  aprobada: {
    label: 'Aprobada ✓',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
  }
};

export const FacuModal: React.FC<FacuModalProps> = ({
  isOpen,
  onClose,
  subjects,
  onUpdateSubjects
}) => {
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<FacuStatus>('cursando');
  const [classesTotal, setClassesTotal] = useState('20');
  const [examDate, setExamDate] = useState('');
  const [examLabel, setExamLabel] = useState('Parcial / Final');

  if (!isOpen) return null;

  const today = new Date();

  const adjustClasses = (id: string, delta: number) => {
    onUpdateSubjects(
      subjects.map((s) =>
        s.id === id
          ? {
              ...s,
              classesDone: Math.max(0, Math.min(s.classesTotal, s.classesDone + delta))
            }
          : s
      )
    );
  };

  const cycleStatus = (id: string) => {
    const order: FacuStatus[] = ['cursando', 'final', 'aprobada'];
    onUpdateSubjects(
      subjects.map((s) => {
        if (s.id !== id) return s;
        const nextIdx = (order.indexOf(s.status) + 1) % order.length;
        return { ...s, status: order[nextIdx] };
      })
    );
  };

  const updateExamDate = (id: string, nextDate: string) => {
    onUpdateSubjects(
      subjects.map((s) => (s.id === id ? { ...s, nextExamDate: nextDate || undefined } : s))
    );
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    const newSub: FacuSubject = {
      id: `sub-${Date.now()}`,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      status,
      classesDone: 0,
      classesTotal: Math.max(1, Number(classesTotal) || 20),
      nextExamDate: examDate || undefined,
      nextExamLabel: examDate ? examLabel.trim() || 'Examen' : undefined
    };
    onUpdateSubjects([newSub, ...subjects]);
    setCode('');
    setName('');
    setExamDate('');
    setAdding(false);
  };

  const handleDelete = (id: string) => {
    onUpdateSubjects(subjects.filter((s) => s.id !== id));
  };

  const approvedCount = subjects.filter((s) => s.status === 'aprobada').length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="w-full max-w-3xl max-h-[90vh] bg-slate-900 border-2 border-violet-500/50 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-slate-900 to-violet-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-500/20 border border-violet-500/50 text-violet-300 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                Jarvis Facu Tracker
              </h2>
              <p className="text-xs font-bold text-slate-400">
                {subjects.length} materias • {approvedCount} aprobadas • Conteo regresivo de finales
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              className="duo-btn-purple text-white text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Materia</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {adding && (
            <form
              onSubmit={handleAddSubject}
              className="bg-slate-950 border-2 border-violet-500/40 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-6 gap-2.5"
            >
              <input
                type="text"
                required
                placeholder="Sigla (ej. SSL)"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-black text-white outline-none"
              />
              <input
                type="text"
                required
                placeholder="Nombre materia"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="sm:col-span-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FacuStatus)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-xs font-bold text-white outline-none"
              >
                <option value="cursando">Cursando</option>
                <option value="final">Para Final</option>
                <option value="aprobada">Aprobada</option>
              </select>
              <input
                type="number"
                min={1}
                placeholder="Clases"
                value={classesTotal}
                onChange={(e) => setClassesTotal(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-white outline-none"
                title="Total de clases/unidades"
              />
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-xs font-bold text-white outline-none"
                title="Fecha próximo parcial o final"
              />
              <div className="sm:col-span-4">
                <input
                  type="text"
                  placeholder="Etiqueta examen (ej. Final Febrero / Parcial 1)"
                  value={examLabel}
                  onChange={(e) => setExamLabel(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                />
              </div>
              <button
                type="submit"
                className="sm:col-span-2 bg-violet-500 hover:bg-violet-400 text-white font-black text-xs py-2 rounded-xl"
              >
                Agregar Materia
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {subjects.map((sub) => {
              const pct = Math.min(
                100,
                Math.round((sub.classesDone / Math.max(1, sub.classesTotal)) * 100)
              );
              const meta = STATUS_META[sub.status];
              let daysLeft: number | null = null;
              if (sub.nextExamDate) {
                try {
                  daysLeft = differenceInCalendarDays(parseISO(sub.nextExamDate), today);
                } catch {
                  daysLeft = null;
                }
              }

              return (
                <div
                  key={sub.id}
                  className={`duo-card p-4 flex flex-col gap-3 ${
                    sub.status === 'aprobada'
                      ? 'border-emerald-500/50 bg-emerald-950/15'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-mono font-black px-2 py-0.5 rounded-lg bg-violet-500/20 text-violet-300 border border-violet-500/50">
                          {sub.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => cycleStatus(sub.id)}
                          className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${meta.badgeClass}`}
                          title="Clic para cambiar estado"
                        >
                          {meta.label}
                        </button>
                      </div>
                      <h3 className="text-sm font-black text-white mt-1 truncate">{sub.name}</h3>
                      {sub.notes && (
                        <p className="text-[11px] text-slate-400 font-medium mt-0.5">{sub.notes}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(sub.id)}
                      className="p-1 text-slate-600 hover:text-rose-400 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Countdown badge + date input */}
                  <div className="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-2.5 py-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                      <span>
                        {daysLeft !== null
                          ? daysLeft < 0
                            ? `${sub.nextExamLabel || 'Examen'} pasó hace ${Math.abs(daysLeft)}d`
                            : daysLeft === 0
                            ? `¡${sub.nextExamLabel || 'Examen'} ES HOY!`
                            : `Faltan ${daysLeft} días (${sub.nextExamLabel || 'Examen'})`
                          : 'Sin fecha de examen'}
                      </span>
                    </div>
                    <input
                      type="date"
                      value={sub.nextExamDate || ''}
                      onChange={(e) => updateExamDate(sub.id, e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-0.5 text-[10px] font-mono text-slate-300 outline-none w-28"
                      title="Editar fecha de examen"
                    />
                  </div>

                  {/* Classes progress stepper */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-400">Clases / Unidades vistas</span>
                      <span className="font-mono font-black text-violet-300">
                        {sub.classesDone}/{sub.classesTotal} ({pct}%)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-900 rounded-full h-2.5 border border-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            pct >= 100
                              ? 'bg-emerald-500'
                              : 'bg-gradient-to-r from-violet-500 to-cyan-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center bg-slate-900 rounded-xl p-0.5 border border-slate-700">
                        <button
                          type="button"
                          onClick={() => adjustClasses(sub.id, -1)}
                          disabled={sub.classesDone <= 0}
                          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-30"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustClasses(sub.id, 1)}
                          disabled={sub.classesDone >= sub.classesTotal}
                          className="w-6 h-6 rounded-lg flex items-center justify-center text-violet-400 hover:bg-violet-500 hover:text-white disabled:opacity-30"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400 font-bold">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" />
            Tip: Tocá el estado de una materia para ciclar entre Cursando → Para Final → Aprobada
          </span>
        </div>
      </div>
    </div>
  );
};
