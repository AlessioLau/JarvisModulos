import React, { useState, useMemo } from 'react';
import {
  ClassScheduleSlot,
  FacuState,
  FacuStatus,
  FacuSubject,
  FacuTab,
  ScheduleDay
} from './types';
import {
  calculateCareerAverage,
  createInitialFacuState,
  loadFacuState,
  saveFacuState,
  SCHEDULE_DAYS
} from './storage';
import {
  getSavedRecords,
  saveRecords,
  getTaskTemplates,
  getMicroHabitTemplates,
  createDayRecordFromTemplate,
  calculateRecordStats,
  getTodayKey
} from '../../ModuloCalendario/src/utils/storage';
import {
  GraduationCap,
  BookOpen,
  CalendarClock,
  Award,
  Plus,
  Minus,
  Trash2,
  Calendar,
  ExternalLink,
  Link2,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  CalendarPlus,
  Filter
} from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import confetti from 'canvas-confetti';

const STATUS_META: Record<
  FacuStatus,
  { label: string; badgeClass: string; borderClass: string }
> = {
  cursando: {
    label: 'Cursando',
    badgeClass: 'bg-sky-950 text-sky-300 border-sky-700/60',
    borderClass: 'border-sky-500/35'
  },
  regular: {
    label: 'Regular',
    badgeClass: 'bg-indigo-950 text-indigo-300 border-indigo-700/60',
    borderClass: 'border-indigo-500/35'
  },
  final: {
    label: 'Para Final',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-700/60',
    borderClass: 'border-amber-500/45'
  },
  aprobada: {
    label: 'Aprobada ✓',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    borderClass: 'border-emerald-500/50'
  }
};

export function App() {
  const [state, setState] = useState<FacuState>(() => loadFacuState());
  const [activeTab, setActiveTab] = useState<FacuTab>('subjects');
  const [statusFilter, setStatusFilter] = useState<FacuStatus | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add Subject form
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<FacuStatus>('cursando');
  const [classesTotal, setClassesTotal] = useState('20');
  const [examDate, setExamDate] = useState('');
  const [examLabel, setExamLabel] = useState('Parcial / Final');
  const [correlatives, setCorrelatives] = useState('');

  // Inline Grade / Link inputs per expanded subject
  const [gradeLabel, setGradeLabel] = useState('Parcial 1');
  const [gradeScore, setGradeScore] = useState('8');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  // Schedule form
  const [schDay, setSchDay] = useState<ScheduleDay>('lun');
  const [schStart, setSchStart] = useState('18:30');
  const [schEnd, setSchEnd] = useState('21:30');
  const [schCode, setSchCode] = useState('');
  const [schRoom, setSchRoom] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const updateState = (updater: (prev: FacuState) => FacuState) => {
    setState((prev) => {
      const next = updater(prev);
      saveFacuState(next);
      return next;
    });
  };

  const today = new Date();

  const filteredSubjects = useMemo(() => {
    if (statusFilter === 'all') return state.subjects;
    return state.subjects.filter((s) => s.status === statusFilter);
  }, [state.subjects, statusFilter]);

  const upcomingExams = useMemo(() => {
    return state.subjects
      .filter((s) => s.status !== 'aprobada' && s.nextExamDate)
      .map((s) => {
        let daysLeft = 999;
        try {
          daysLeft = differenceInCalendarDays(parseISO(s.nextExamDate!), today);
        } catch {
          daysLeft = 999;
        }
        return { subject: s, daysLeft };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [state.subjects]);

  const approvedCount = state.subjects.filter((s) => s.status === 'aprobada').length;
  const finalCount = state.subjects.filter((s) => s.status === 'final').length;
  const cursandoCount = state.subjects.filter((s) => s.status === 'cursando').length;
  const careerAvg = calculateCareerAverage(state.subjects);
  const careerPct = Math.min(
    100,
    Math.round((approvedCount / Math.max(1, state.totalCareerSubjects)) * 100)
  );

  // --- HANDLERS ---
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
      nextExamLabel: examDate ? examLabel.trim() || 'Examen' : undefined,
      correlatives: correlatives.trim() || undefined,
      grades: [],
      links: []
    };
    updateState((prev) => ({ ...prev, subjects: [newSub, ...prev.subjects] }));
    setCode('');
    setName('');
    setExamDate('');
    setCorrelatives('');
    setShowAddSubject(false);
    notify(`✓ Materia ${newSub.code} agregada`);
  };

  const adjustClasses = (id: string, delta: number) => {
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === id
          ? {
              ...s,
              classesDone: Math.max(0, Math.min(s.classesTotal, s.classesDone + delta))
            }
          : s
      )
    }));
  };

  const cycleStatus = (id: string) => {
    const order: FacuStatus[] = ['cursando', 'regular', 'final', 'aprobada'];
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        if (s.id !== id) return s;
        const nextStatus = order[(order.indexOf(s.status) + 1) % order.length];
        if (nextStatus === 'aprobada') {
          confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
          notify(`🎉 ¡${s.code} marcada como APROBADA!`);
        }
        return { ...s, status: nextStatus };
      })
    }));
  };

  const handleAddGrade = (subId: string) => {
    const num = parseFloat(gradeScore);
    if (!gradeLabel.trim() || isNaN(num) || num < 1 || num > 10) return;
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subId
          ? {
              ...s,
              grades: [
                ...s.grades,
                { id: `gr-${Date.now()}`, label: gradeLabel.trim(), score: num }
              ]
            }
          : s
      )
    }));
    setGradeLabel('');
    notify('✓ Nota registrada');
  };

  const handleDeleteGrade = (subId: string, gradeId: string) => {
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subId
          ? { ...s, grades: s.grades.filter((g) => g.id !== gradeId) }
          : s
      )
    }));
  };

  const handleAddLink = (subId: string) => {
    if (!linkLabel.trim() || !linkUrl.trim()) return;
    const cleanUrl = /^https?:\/\//i.test(linkUrl.trim())
      ? linkUrl.trim()
      : `https://${linkUrl.trim()}`;
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subId
          ? {
              ...s,
              links: [
                ...s.links,
                { id: `lk-${Date.now()}`, label: linkLabel.trim(), url: cleanUrl }
              ]
            }
          : s
      )
    }));
    setLinkLabel('');
    setLinkUrl('');
    notify('✓ Link guardado en la materia');
  };

  const handleDeleteLink = (subId: string, linkId: string) => {
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subId
          ? { ...s, links: s.links.filter((l) => l.id !== linkId) }
          : s
      )
    }));
  };

  const handlePushStudyTaskToCalendario = (sub: FacuSubject) => {
    const todayKey = getTodayKey();
    const records = getSavedRecords();
    const templates = getTaskTemplates();
    const microLabels = getMicroHabitTemplates();
    const dayRec =
      records[todayKey] || createDayRecordFromTemplate(todayKey, templates, microLabels);

    const title = `Repasar ${sub.code} (${sub.nextExamLabel || sub.name})`;
    const alreadyExists = dayRec.tasks.some(
      (t) => t.title.toLowerCase() === title.toLowerCase()
    );
    if (alreadyExists) {
      notify('Esa tarea ya está cargada hoy en tu Calendario');
      return;
    }

    const updated = calculateRecordStats({
      ...dayRec,
      tasks: [
        ...dayRec.tasks,
        {
          id: `task-facu-${Date.now()}`,
          title,
          description: sub.notes,
          category: 'optional',
          completed: false,
          icon: 'book',
          isOneOff: true,
          area: 'facu'
        }
      ]
    });
    saveRecords({ ...records, [todayKey]: updated });
    notify(`✓ "${title}" enviada a tu Rutina de hoy 📅`);
  };

  const handleAddScheduleSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schCode.trim()) return;
    const slot: ClassScheduleSlot = {
      id: `sch-${Date.now()}`,
      day: schDay,
      startTime: schStart,
      endTime: schEnd,
      subjectCode: schCode.trim().toUpperCase(),
      room: schRoom.trim() || undefined
    };
    updateState((prev) => ({ ...prev, schedule: [...prev.schedule, slot] }));
    setSchCode('');
    setSchRoom('');
    notify('✓ Horario agregado');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 font-sans selection:bg-violet-500 selection:text-white">
      <div className="fixed top-1/4 left-1/3 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-10 right-1/4 w-80 h-80 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-violet-950/95 border-2 border-violet-400 text-violet-100 px-4 py-2 rounded-2xl text-xs font-black shadow-2xl animate-fadeIn">
          {toast}
        </div>
      )}

      <div className="w-full max-w-6xl mx-auto relative z-10 flex flex-col gap-5 animate-fadeIn">
        {/* HEADER */}
        <header className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-500 flex items-center justify-center font-black text-white shadow-duo-purple">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-black text-base sm:text-lg tracking-tight text-white leading-none">
                  JARVIS FACU
                </h1>
                <span className="text-[10px] font-extrabold text-violet-300 bg-violet-950/90 px-2 py-0.5 rounded-full border border-violet-700/70">
                  {state.careerName}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                {state.subjects.length} materias • {finalCount} para final • {approvedCount}{' '}
                aprobadas {careerAvg.avg !== null ? `• Promedio ${careerAvg.avg}` : ''}
              </p>
            </div>
          </div>

          {/* Main Tabs */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-2xl border-2 border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('subjects')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'subjects'
                  ? 'bg-violet-500 text-white shadow-duo-purple'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Materias</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'schedule'
                  ? 'bg-violet-500 text-white shadow-duo-purple'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Horarios & Exámenes</span>
              {upcomingExams.length > 0 && (
                <span className="text-[10px] font-mono bg-black/25 px-1.5 rounded-full">
                  {upcomingExams.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('career')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                activeTab === 'career'
                  ? 'bg-violet-500 text-white shadow-duo-purple'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Carrera</span>
            </button>
          </div>
        </header>

        {/* TAB 1: MATERIAS */}
        {activeTab === 'subjects' && (
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                {(['all', 'cursando', 'regular', 'final', 'aprobada'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-black border transition-all ${
                      statusFilter === st
                        ? 'bg-violet-500 text-white border-violet-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {st === 'all' ? 'Todas' : STATUS_META[st].label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAddSubject((v) => !v)}
                className="duo-btn-purple text-white text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1 active:scale-95"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Nueva Materia</span>
              </button>
            </div>

            {showAddSubject && (
              <form
                onSubmit={handleAddSubject}
                className="duo-card p-4 bg-slate-900 border-violet-500/50 grid grid-cols-1 sm:grid-cols-6 gap-2.5"
              >
                <input
                  type="text"
                  required
                  placeholder="Sigla (ej. SSL)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="bg-slate-950 border-2 border-slate-800 focus:border-violet-400 rounded-xl px-3 py-2 text-xs font-black text-white outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Nombre completo de la materia"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="sm:col-span-2 bg-slate-950 border-2 border-slate-800 focus:border-violet-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as FacuStatus)}
                  className="bg-slate-950 border-2 border-slate-800 rounded-xl px-2 py-2 text-xs font-bold text-white outline-none"
                >
                  <option value="cursando">Cursando</option>
                  <option value="regular">Regular</option>
                  <option value="final">Para Final</option>
                  <option value="aprobada">Aprobada</option>
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Clases"
                  value={classesTotal}
                  onChange={(e) => setClassesTotal(e.target.value)}
                  className="bg-slate-950 border-2 border-slate-800 rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-white outline-none"
                  title="Total de clases / unidades"
                />
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="bg-slate-950 border-2 border-slate-800 rounded-xl px-2 py-2 text-xs font-bold text-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Etiqueta examen (ej. Final Febrero)"
                  value={examLabel}
                  onChange={(e) => setExamLabel(e.target.value)}
                  className="sm:col-span-2 bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Correlativas (ej. Requiere AM1 / Habilita SO)"
                  value={correlatives}
                  onChange={(e) => setCorrelatives(e.target.value)}
                  className="sm:col-span-2 bg-slate-950 border-2 border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 bg-violet-500 hover:bg-violet-400 text-white font-black text-xs py-2 rounded-xl"
                >
                  Guardar Materia
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSubjects.map((sub) => {
                const pct = Math.min(
                  100,
                  Math.round((sub.classesDone / Math.max(1, sub.classesTotal)) * 100)
                );
                const meta = STATUS_META[sub.status];
                const isExpanded = expandedId === sub.id;
                let daysLeft: number | null = null;
                if (sub.nextExamDate) {
                  try {
                    daysLeft = differenceInCalendarDays(parseISO(sub.nextExamDate), today);
                  } catch {
                    daysLeft = null;
                  }
                }
                const subAvg =
                  sub.grades.length > 0
                    ? (
                        sub.grades.reduce((sum, g) => sum + g.score, 0) / sub.grades.length
                      ).toFixed(1)
                    : null;

                return (
                  <div
                    key={sub.id}
                    className={`duo-card p-4 bg-slate-900/90 flex flex-col gap-3 ${meta.borderClass}`}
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
                            className={`text-[10px] font-black px-2 py-0.5 rounded-lg border transition-transform active:scale-95 ${meta.badgeClass}`}
                            title="Tocá para cambiar estado (Cursando → Regular → Final → Aprobada)"
                          >
                            {meta.label}
                          </button>
                          {subAvg && (
                            <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-cyan-950/80 text-cyan-300 border border-cyan-700/60">
                              Prom: {subAvg}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-white mt-1">
                          {sub.name}
                        </h3>
                        {sub.correlatives && (
                          <p className="text-[10px] font-bold text-indigo-300/90 mt-0.5">
                            🔗 {sub.correlatives}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePushStudyTaskToCalendario(sub)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500/20 text-slate-400 hover:text-cyan-300"
                          title="Crear tarea de repaso hoy en ModuloCalendario"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              subjects: prev.subjects.filter((s) => s.id !== sub.id)
                            }))
                          }
                          className="p-1.5 text-slate-600 hover:text-rose-400 rounded-lg"
                          title="Eliminar materia"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Exam countdown + inline date picker */}
                    <div className="flex items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-200 min-w-0">
                        <Calendar className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                        <span className="truncate">
                          {daysLeft !== null
                            ? daysLeft < 0
                              ? `${sub.nextExamLabel || 'Examen'} pasó hace ${Math.abs(daysLeft)}d`
                              : daysLeft === 0
                              ? `¡${sub.nextExamLabel || 'Examen'} ES HOY!`
                              : `Faltan ${daysLeft}d — ${sub.nextExamLabel || 'Examen'}`
                            : 'Sin examen agendado'}
                        </span>
                      </div>
                      <input
                        type="date"
                        value={sub.nextExamDate || ''}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            subjects: prev.subjects.map((s) =>
                              s.id === sub.id
                                ? { ...s, nextExamDate: e.target.value || undefined }
                                : s
                            )
                          }))
                        }
                        className="bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-0.5 text-[10px] font-mono text-slate-300 outline-none w-28 shrink-0"
                      />
                    </div>

                    {/* Classes progress bar + stepper */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-slate-400">Clases / Unidades vistas</span>
                        <span className="font-mono font-black text-violet-300">
                          {sub.classesDone}/{sub.classesTotal} ({pct}%)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-950 rounded-full h-2.5 border border-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              pct >= 100
                                ? 'bg-emerald-500'
                                : 'bg-gradient-to-r from-violet-500 to-cyan-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700">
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
                            className="w-6 h-6 rounded-lg flex items-center justify-center text-violet-300 hover:bg-violet-500 hover:text-white disabled:opacity-30"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Grades pills preview + Expand toggle */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 flex-wrap">
                      <div className="flex items-center gap-1 flex-wrap">
                        {sub.grades.map((g) => (
                          <span
                            key={g.id}
                            className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-lg border ${
                              g.score >= 6
                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                                : 'bg-rose-950/80 text-rose-300 border-rose-700/60'
                            }`}
                          >
                            {g.label}: {g.score}
                          </span>
                        ))}
                        {sub.links.length > 0 && (
                          <span className="text-[10px] font-bold text-cyan-400 px-1.5">
                            🔗 {sub.links.length} link{sub.links.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                        className="text-[11px] font-black text-violet-300 hover:text-white"
                      >
                        {isExpanded ? 'Ocultar detalle ▲' : 'Notas, Links & Apuntes ▼'}
                      </button>
                    </div>

                    {/* Expanded Drawer inside card: Grades + Links + Editable Notes */}
                    {isExpanded && (
                      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 space-y-3 animate-fadeIn">
                        {/* Notes */}
                        <div>
                          <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                            Notas de estudio / Temario
                          </label>
                          <textarea
                            rows={2}
                            value={sub.notes || ''}
                            onChange={(e) =>
                              updateState((prev) => ({
                                ...prev,
                                subjects: prev.subjects.map((s) =>
                                  s.id === sub.id ? { ...s, notes: e.target.value } : s
                                )
                              }))
                            }
                            placeholder="Anotá qué entra en el parcial, profes o temas pendientes..."
                            className="w-full bg-slate-900 border border-slate-800 focus:border-violet-400 rounded-xl p-2 text-xs text-slate-200 outline-none"
                          />
                        </div>

                        {/* Add Grade */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-black uppercase text-slate-500">
                            Parciales / TPs / Finales (1 a 10)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Ej. Parcial 2 / Final"
                              value={gradeLabel}
                              onChange={(e) => setGradeLabel(e.target.value)}
                              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                            />
                            <input
                              type="number"
                              min={1}
                              max={10}
                              step={0.5}
                              value={gradeScore}
                              onChange={(e) => setGradeScore(e.target.value)}
                              className="w-16 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1.5 text-xs font-mono font-black text-white text-center outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddGrade(sub.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-violet-500 text-white text-xs font-black"
                            >
                              + Nota
                            </button>
                          </div>
                          {sub.grades.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {sub.grades.map((g) => (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => handleDeleteGrade(sub.id, g.id)}
                                  className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:border-rose-500 hover:text-rose-300"
                                  title="Clic para borrar nota"
                                >
                                  {g.label}: {g.score} ✕
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Add Links */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-1">
                            <Link2 className="w-3 h-3" /> Links de Drive / YouTube / Campus
                          </span>
                          <div className="flex flex-col sm:flex-row gap-1.5">
                            <input
                              type="text"
                              placeholder="Nombre (ej. Drive Resúmenes)"
                              value={linkLabel}
                              onChange={(e) => setLinkLabel(e.target.value)}
                              className="sm:w-40 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                            />
                            <input
                              type="text"
                              placeholder="https://..."
                              value={linkUrl}
                              onChange={(e) => setLinkUrl(e.target.value)}
                              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddLink(sub.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black shrink-0"
                            >
                              + Link
                            </button>
                          </div>
                          {sub.links.length > 0 && (
                            <div className="space-y-1 pt-1">
                              {sub.links.map((lk) => (
                                <div
                                  key={lk.id}
                                  className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs"
                                >
                                  <a
                                    href={lk.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-cyan-300 hover:underline font-bold flex items-center gap-1.5 truncate"
                                  >
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{lk.label}</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteLink(sub.id, lk.id)}
                                    className="text-slate-500 hover:text-rose-400 ml-2"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 2: HORARIOS & PRÓXIMOS EXÁMENES */}
        {activeTab === 'schedule' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Upcoming Exams */}
            <div className="lg:col-span-5 duo-card p-4 bg-slate-900/90 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-black uppercase tracking-wider text-white">
                  Próximos Exámenes & Finales
                </h2>
              </div>

              {upcomingExams.length === 0 ? (
                <p className="text-xs text-slate-500 font-bold py-6 text-center">
                  No tenés fechas de examen cargadas todavía.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingExams.map(({ subject, daysLeft }) => (
                    <div
                      key={subject.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                        daysLeft <= 7
                          ? 'bg-rose-950/40 border-rose-500/60'
                          : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono font-black text-violet-300">
                            {subject.code}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400 truncate">
                            • {subject.nextExamLabel || 'Examen'}
                          </span>
                        </div>
                        <p className="text-xs font-extrabold text-white truncate">{subject.name}</p>
                        <span className="text-[10px] font-mono text-slate-400">
                          📅 {subject.nextExamDate}
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`text-xs font-mono font-black px-2.5 py-1 rounded-xl ${
                            daysLeft < 0
                              ? 'bg-slate-800 text-slate-400'
                              : daysLeft <= 7
                              ? 'bg-rose-500 text-white'
                              : 'bg-violet-500/20 text-violet-200 border border-violet-500/50'
                          }`}
                        >
                          {daysLeft < 0
                            ? `Hace ${Math.abs(daysLeft)}d`
                            : daysLeft === 0
                            ? 'HOY'
                            : `${daysLeft}d`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePushStudyTaskToCalendario(subject)}
                          className="text-[10px] font-black text-cyan-300 hover:underline"
                        >
                          + A Rutina hoy
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weekly Timetable */}
            <div className="lg:col-span-7 duo-card p-4 bg-slate-900/90 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-violet-400" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-white">
                    Horarios de Cursado / Consulta
                  </h2>
                </div>
              </div>

              <form
                onSubmit={handleAddScheduleSlot}
                className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-950/80 border border-slate-800 rounded-2xl p-3"
              >
                <select
                  value={schDay}
                  onChange={(e) => setSchDay(e.target.value as ScheduleDay)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-xs font-bold text-white outline-none"
                >
                  {SCHEDULE_DAYS.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={schStart}
                  onChange={(e) => setSchStart(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-xs font-mono text-white outline-none"
                />
                <input
                  type="time"
                  value={schEnd}
                  onChange={(e) => setSchEnd(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-xs font-mono text-white outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Materia (AM2)"
                  value={schCode}
                  onChange={(e) => setSchCode(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-black text-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Aula / Zoom"
                  value={schRoom}
                  onChange={(e) => setSchRoom(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                />
                <button
                  type="submit"
                  className="bg-violet-500 hover:bg-violet-400 text-white text-xs font-black rounded-xl py-1.5"
                >
                  + Sumar
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {SCHEDULE_DAYS.map((day) => {
                  const slots = state.schedule
                    .filter((sl) => sl.day === day.key)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
                  return (
                    <div
                      key={day.key}
                      className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2"
                    >
                      <span className="text-[11px] font-black uppercase text-violet-300 border-b border-slate-800 pb-1">
                        {day.label}
                      </span>
                      {slots.length === 0 ? (
                        <span className="text-[11px] text-slate-600 font-semibold">Libre</span>
                      ) : (
                        slots.map((sl) => (
                          <div
                            key={sl.id}
                            className="bg-slate-900 border border-violet-500/30 rounded-xl p-2 flex items-start justify-between gap-1"
                          >
                            <div>
                              <span className="text-xs font-mono font-black text-white block">
                                {sl.subjectCode}
                              </span>
                              <span className="text-[10px] font-mono text-cyan-300">
                                {sl.startTime}–{sl.endTime}
                              </span>
                              {sl.room && (
                                <span className="text-[10px] text-slate-400 block">{sl.room}</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateState((prev) => ({
                                  ...prev,
                                  schedule: prev.schedule.filter((x) => x.id !== sl.id)
                                }))
                              }
                              className="text-slate-600 hover:text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: CARRERA & PROMEDIO */}
        {activeTab === 'career' && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="duo-card p-5 bg-gradient-to-br from-slate-900 to-violet-950/35 border-violet-500/40 md:col-span-2 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-base font-black text-white">Progreso de la Carrera</h2>
                  <p className="text-xs text-slate-400 font-medium">
                    Ajustá el nombre y el total de materias de tu plan de estudios
                  </p>
                </div>
                <span className="text-2xl font-mono font-black text-violet-300">{careerPct}%</span>
              </div>

              <div className="w-full bg-slate-950 rounded-full h-4 border border-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${careerPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
                  <span className="text-2xl font-mono font-black text-emerald-400 block">
                    {approvedCount}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">Aprobadas</span>
                </div>
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
                  <span className="text-2xl font-mono font-black text-amber-400 block">
                    {finalCount}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">Para Final</span>
                </div>
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3">
                  <span className="text-2xl font-mono font-black text-sky-400 block">
                    {cursandoCount}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">Cursando</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                    Nombre de tu Carrera
                  </label>
                  <input
                    type="text"
                    value={state.careerName}
                    onChange={(e) =>
                      updateState((prev) => ({ ...prev, careerName: e.target.value }))
                    }
                    className="w-full bg-slate-950 border border-slate-800 focus:border-violet-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                    Total materias del plan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={state.totalCareerSubjects}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        totalCareerSubjects: Math.max(1, Number(e.target.value) || 36)
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-800 focus:border-violet-400 rounded-xl px-3 py-2 text-xs font-mono font-black text-white outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="duo-card p-5 bg-slate-900/90 border-cyan-500/40 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <Award className="w-8 h-8 text-cyan-400" />
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  Promedio General
                </h3>
                <p className="text-4xl font-mono font-black text-cyan-300">
                  {careerAvg.avg !== null ? careerAvg.avg : '—'}
                </p>
                <p className="text-xs text-slate-400 font-semibold">
                  Calculado sobre {careerAvg.count} nota{careerAvg.count === 1 ? '' : 's'} cargada
                  {careerAvg.count === 1 ? '' : 's'} en tus materias.
                </p>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 text-[11px] text-slate-300 font-semibold">
                💡 Tip: Expandí cualquier materia en la pestaña <strong>Materias</strong> para
                cargar parciales, TPs y notas de finales.
              </div>
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-bold flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" />
            <span>Jarvis Facu Engine • Materias, Notas, Horarios & Promedio</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (confirm('¿Restablecer los datos de ejemplo de Jarvis Facu?')) {
                const seed = createInitialFacuState();
                setState(seed);
                saveFacuState(seed);
              }
            }}
            className="text-slate-500 hover:text-rose-400 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset ejemplo</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

export default App;
