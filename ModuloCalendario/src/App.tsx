import { useState, useEffect, useMemo, useRef } from 'react';
import { BrainTargetColumn, Task, TaskArea, DayRecord, ViewMode } from './types';
import {
  getTodayKey,
  getSavedRecords,
  saveRecords,
  getTaskTemplates,
  saveTaskTemplates,
  getMicroHabitTemplates,
  saveMicroHabitTemplates,
  buildMicroHabitsFromLabels,
  createDayRecordFromTemplate,
  calculateRecordStats,
  calculateStreak,
  findRolloverTasks,
  seedInitialHistoryIfEmpty,
  elevateTaskToBrain,
  syncTaskStateToLinkedBrainCard,
  promoteDailyNoteToBrainNote,
  DEFAULT_TASK_TEMPLATES,
  TASK_AREAS
} from './utils/storage';
import { sound } from './utils/sound';
import { triggerRewardUnlockConfetti } from './utils/confetti';
import { HeaderWidget } from './components/HeaderWidget';
import { TaskCard } from './components/TaskCard';
import { JarvisMascot } from './components/JarvisMascot';
import { CalendarModal } from './components/CalendarModal';
import { NewTaskModal } from './components/NewTaskModal';
import { DesktopDashboard } from './components/DesktopDashboard';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { WeekStrip } from './components/WeekStrip';
import { RutinarioBar } from './components/RutinarioBar';
import { DailyJournalBox } from './components/DailyJournalBox';
import { HistorySearchModal } from './components/HistorySearchModal';
import { ShieldAlert, Sparkles, Gift, CheckCircle2, Lock, Zap, History, Brain, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export function App() {
  const [selectedDateStr, setSelectedDateStr] = useState<string>(getTodayKey());
  const [records, setRecords] = useState<Record<string, DayRecord>>({});
  const [templates, setTemplates] = useState<Task[]>([]);
  const [microHabitLabels, setMicroHabitLabels] = useState<string[]>([]);
  const [areaFilter, setAreaFilter] = useState<TaskArea | 'all'>('all');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<ViewMode>('widget');
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isNewTaskOpen, setIsNewTaskOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [bridgeToast, setBridgeToast] = useState<string | null>(null);

  const showBridgeToast = (msg: string) => {
    setBridgeToast(msg);
    setTimeout(() => setBridgeToast(null), 3000);
  };

  const prevUnlockedRef = useRef<boolean>(false);

  useEffect(() => {
    seedInitialHistoryIfEmpty();
    const loadedRecords = getSavedRecords();
    let loadedTemplates = getTaskTemplates();
    const loadedMicro = getMicroHabitTemplates();

    let templatesUpdated = false;
    loadedTemplates = loadedTemplates.map((t) => {
      if (
        (t.title.toLowerCase().includes('ejercicio') || t.title.toLowerCase().includes('gym')) &&
        (!t.activeDays || t.activeDays.length === 7)
      ) {
        templatesUpdated = true;
        return {
          ...t,
          activeDays: [1, 3, 5],
          area: t.area || 'salud',
          description: 'Entrenamiento físico (3 días por semana: Lun, Mié, Vie)'
        };
      }
      return t;
    });

    if (templatesUpdated) {
      saveTaskTemplates(loadedTemplates);
    }

    setRecords(loadedRecords);
    setTemplates(loadedTemplates);
    setMicroHabitLabels(loadedMicro);

    const savedSound = localStorage.getItem('jarvis_sound_enabled');
    if (savedSound !== null) {
      const isEnabled = savedSound === 'true';
      setSoundEnabled(isEnabled);
      sound.enabled = isEnabled;
    }

    const savedView = localStorage.getItem('jarvis_view_mode') as ViewMode | null;
    if (savedView) {
      setViewMode(savedView);
    } else if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setViewMode('expanded');
    } else {
      setViewMode('widget');
    }
  }, []);

  const toggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    sound.enabled = nextVal;
    localStorage.setItem('jarvis_sound_enabled', String(nextVal));
    sound.playClick();
  };

  const toggleViewMode = () => {
    const nextMode: ViewMode = viewMode === 'widget' ? 'expanded' : 'widget';
    setViewMode(nextMode);
    localStorage.setItem('jarvis_view_mode', nextMode);
  };

  const currentRecord = useMemo((): DayRecord => {
    if (records[selectedDateStr]) {
      const rec = records[selectedDateStr];
      // Backwards compatibility for old records that didn't have microHabits yet
      if (!rec.microHabits) {
        return {
          ...rec,
          microHabits: buildMicroHabitsFromLabels(
            microHabitLabels.length > 0 ? microHabitLabels : getMicroHabitTemplates()
          )
        };
      }
      return rec;
    }
    return createDayRecordFromTemplate(
      selectedDateStr,
      templates.length > 0 ? templates : DEFAULT_TASK_TEMPLATES,
      microHabitLabels.length > 0 ? microHabitLabels : getMicroHabitTemplates()
    );
  }, [records, selectedDateStr, templates, microHabitLabels]);

  const streakStats = useMemo(() => calculateStreak(records), [records]);

  const rolloverInfo = useMemo(
    () => findRolloverTasks(selectedDateStr, records, currentRecord, templates),
    [selectedDateStr, records, currentRecord, templates]
  );

  const mandatoryTasks = useMemo(
    () => currentRecord.tasks.filter((t) => t.category === 'mandatory'),
    [currentRecord.tasks]
  );

  const optionalTasks = useMemo(
    () => currentRecord.tasks.filter((t) => t.category === 'optional'),
    [currentRecord.tasks]
  );

  const rewardTasks = useMemo(
    () => currentRecord.tasks.filter((t) => t.category === 'reward'),
    [currentRecord.tasks]
  );

  const visibleMandatory =
    areaFilter === 'all'
      ? mandatoryTasks
      : mandatoryTasks.filter((t) => t.area === areaFilter);

  const visibleOptional =
    areaFilter === 'all'
      ? optionalTasks
      : optionalTasks.filter((t) => t.area === areaFilter);

  const completedMandatoryCount = mandatoryTasks.filter((t) => t.completed).length;
  const allMandatoryDone =
    mandatoryTasks.length > 0 && completedMandatoryCount === mandatoryTasks.length;
  const completionRate =
    mandatoryTasks.length > 0
      ? Math.round((completedMandatoryCount / mandatoryTasks.length) * 100)
      : 0;

  useEffect(() => {
    if (allMandatoryDone && !prevUnlockedRef.current) {
      sound.playUnlockRewards();
      triggerRewardUnlockConfetti();
    }
    prevUnlockedRef.current = allMandatoryDone;
  }, [allMandatoryDone]);

  const persistCurrentRecord = (updatedRec: DayRecord) => {
    const calculated = calculateRecordStats(updatedRec);
    const nextRecords = {
      ...records,
      [selectedDateStr]: calculated
    };
    setRecords(nextRecords);
    saveRecords(nextRecords);
  };

  const updateCurrentRecordTasks = (newTasks: Task[]) => {
    persistCurrentRecord({
      ...currentRecord,
      tasks: newTasks
    });
  };

  const handleToggleTask = (taskId: string) => {
    const newTasks = currentRecord.tasks.map((t) => {
      if (t.id === taskId) {
        const nextCompleted = !t.completed;
        const updated: Task = {
          ...t,
          completed: nextCompleted,
          currentValue: t.hasCounter ? (nextCompleted ? t.targetValue : 0) : undefined
        };
        syncTaskStateToLinkedBrainCard(updated);
        return updated;
      }
      return t;
    });
    updateCurrentRecordTasks(newTasks);
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    const newTasks = currentRecord.tasks.map((t) => {
      if (t.id !== taskId || !t.subtasks) return t;
      const updatedSubtasks = t.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, done: !s.done } : s
      );
      const updated: Task = { ...t, subtasks: updatedSubtasks };
      syncTaskStateToLinkedBrainCard(updated);
      return updated;
    });
    updateCurrentRecordTasks(newTasks);
  };

  const handleUpdateCounter = (taskId: string, newValue: number) => {
    const newTasks = currentRecord.tasks.map((t) => {
      if (t.id === taskId) {
        const isDone = t.targetValue !== undefined && newValue >= t.targetValue;
        const updated: Task = { ...t, currentValue: newValue, completed: isDone };
        syncTaskStateToLinkedBrainCard(updated);
        return updated;
      }
      return t;
    });
    updateCurrentRecordTasks(newTasks);
  };

  const handleClaimReward = (taskId: string) => {
    const newTasks = currentRecord.tasks.map((t) =>
      t.id === taskId ? { ...t, claimed: !t.claimed } : t
    );
    updateCurrentRecordTasks(newTasks);
  };

  const handleDeleteTask = (taskId: string) => {
    updateCurrentRecordTasks(currentRecord.tasks.filter((t) => t.id !== taskId));
  };

  const handleToggleMicroHabit = (habitId: string) => {
    const currentHabits = currentRecord.microHabits || [];
    const nextHabits = currentHabits.map((h) =>
      h.id === habitId ? { ...h, done: !h.done } : h
    );
    persistCurrentRecord({
      ...currentRecord,
      microHabits: nextHabits
    });
  };

  const handleAddMicroHabit = (label: string) => {
    const nextLabels = [...microHabitLabels, label];
    setMicroHabitLabels(nextLabels);
    saveMicroHabitTemplates(nextLabels);

    const currentHabits = currentRecord.microHabits || [];
    persistCurrentRecord({
      ...currentRecord,
      microHabits: [
        ...currentHabits,
        { id: `mh-${Date.now()}`, label, done: false }
      ]
    });
  };

  const handleRemoveMicroHabit = (habitId: string, label: string) => {
    const nextLabels = microHabitLabels.filter((l) => l !== label);
    setMicroHabitLabels(nextLabels);
    saveMicroHabitTemplates(nextLabels);

    const currentHabits = currentRecord.microHabits || [];
    persistCurrentRecord({
      ...currentRecord,
      microHabits: currentHabits.filter((h) => h.id !== habitId)
    });
  };

  const handleChangeNote = (nextNote: string) => {
    persistCurrentRecord({
      ...currentRecord,
      note: nextNote
    });
  };

  const handlePromoteNoteToBrain = (noteText: string) => {
    const ok = promoteDailyNoteToBrainNote(selectedDateStr, noteText);
    if (ok) {
      showBridgeToast('📌 Nota del día guardada también como Nota fija en Cerebro');
    }
  };

  const handleBringRolloverTasks = () => {
    if (rolloverInfo.tasks.length === 0 || !rolloverInfo.sourceDate) return;
    sound.playCheck();
    const sourceDate = rolloverInfo.sourceDate;
    const cloned: Task[] = rolloverInfo.tasks.map((t) => ({
      ...t,
      id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isOneOff: true,
      completed: false,
      rolledOverFrom: t.rolledOverFrom || sourceDate,
      rolloverCount: (t.rolloverCount || 0) + 1
    }));
    updateCurrentRecordTasks([...currentRecord.tasks, ...cloned]);
    showBridgeToast(
      `↩️ ${cloned.length} pendiente${cloned.length > 1 ? 's' : ''} traído${
        cloned.length > 1 ? 's' : ''
      } y marcado${cloned.length > 1 ? 's' : ''} con fecha de origen`
    );
  };

  const handleDismissRolloverTasks = () => {
    if (rolloverInfo.tasks.length === 0 || !rolloverInfo.sourceDate) return;
    sound.playClick();
    const srcDate = rolloverInfo.sourceDate;
    const srcRec = records[srcDate];
    if (!srcRec) return;

    const dismissIds = new Set(rolloverInfo.tasks.map((t) => t.id));
    const updatedSrc: DayRecord = {
      ...srcRec,
      tasks: srcRec.tasks.map((t) =>
        dismissIds.has(t.id) ? { ...t, rolloverDismissed: true } : t
      )
    };
    const nextRecords = { ...records, [srcDate]: updatedSrc };
    setRecords(nextRecords);
    saveRecords(nextRecords);
    showBridgeToast('✓ Pendientes anteriores descartados (no volverán a aparecer)');
  };

  const handleElevateToBrain = (task: Task, column: BrainTargetColumn) => {
    const cardId = elevateTaskToBrain(task, column, selectedDateStr);
    const trailEntry = {
      id: `elev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      cardId,
      title: task.title,
      column,
      area: task.area,
      elevatedAt: format(new Date(), 'HH:mm')
    };

    persistCurrentRecord({
      ...currentRecord,
      tasks: currentRecord.tasks.filter((t) => t.id !== task.id),
      elevatedToBrain: [trailEntry, ...(currentRecord.elevatedToBrain || [])]
    });

    showBridgeToast(`🧠 "${task.title}" elevada a Cerebro (${column}) y quitada del día`);
  };

  const handleDismissElevated = (elevId: string) => {
    persistCurrentRecord({
      ...currentRecord,
      elevatedToBrain: (currentRecord.elevatedToBrain || []).filter((e) => e.id !== elevId)
    });
  };

  const handleOpenCreateTask = () => {
    setEditingTask(null);
    setIsNewTaskOpen(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setEditingTask(task);
    setIsNewTaskOpen(true);
  };

  const handleSaveTask = (
    taskData: Omit<Task, 'id' | 'completed'>,
    saveAsTemplate: boolean,
    existingId?: string
  ) => {
    if (existingId) {
      const updatedTasks = currentRecord.tasks.map((t) =>
        t.id === existingId ? { ...t, ...taskData } : t
      );
      updateCurrentRecordTasks(updatedTasks);

      if (saveAsTemplate && !taskData.isOneOff) {
        const matched = templates.some(
          (tmpl) =>
            existingId.startsWith(tmpl.id) ||
            tmpl.title.toLowerCase() === taskData.title.toLowerCase()
        );
        const updatedTemplates = matched
          ? templates.map((tmpl) =>
              existingId.startsWith(tmpl.id) ||
              tmpl.title.toLowerCase() === taskData.title.toLowerCase()
                ? { ...tmpl, ...taskData }
                : tmpl
            )
          : [...templates, { ...taskData, id: `tmpl-${Date.now()}`, completed: false }];
        setTemplates(updatedTemplates);
        saveTaskTemplates(updatedTemplates);
      }
    } else {
      const newTask: Task = {
        ...taskData,
        id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        completed: false
      };

      updateCurrentRecordTasks([...currentRecord.tasks, newTask]);

      if (saveAsTemplate && !taskData.isOneOff) {
        const newTemplates = [...templates, newTask];
        setTemplates(newTemplates);
        saveTaskTemplates(newTemplates);
      }
    }
  };

  const handleSyncDayWithTemplates = () => {
    sound.playClick();
    // Preserve one-off tasks and note from this day while refreshing recurring routine tasks
    const existingOneOffs = currentRecord.tasks.filter((t) => t.isOneOff);
    const freshRecord = createDayRecordFromTemplate(
      selectedDateStr,
      templates.length > 0 ? templates : DEFAULT_TASK_TEMPLATES,
      microHabitLabels
    );
    persistCurrentRecord({
      ...freshRecord,
      tasks: [...freshRecord.tasks, ...existingOneOffs],
      note: currentRecord.note || '',
      elevatedToBrain: currentRecord.elevatedToBrain || []
    });
  };

  const handleResetToDefaults = () => {
    setTemplates(DEFAULT_TASK_TEMPLATES);
    saveTaskTemplates(DEFAULT_TASK_TEMPLATES);
    const rec = createDayRecordFromTemplate(selectedDateStr, DEFAULT_TASK_TEMPLATES, microHabitLabels);
    persistCurrentRecord(rec);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 font-sans selection:bg-cyan-500 selection:text-white">
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-10 left-1/3 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {bridgeToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-purple-950/95 border-2 border-purple-400 text-purple-100 px-4 py-2 rounded-2xl text-xs font-black shadow-2xl animate-fadeIn">
          {bridgeToast}
        </div>
      )}

      {viewMode === 'expanded' ? (
        <DesktopDashboard
          currentDateStr={selectedDateStr}
          onSelectDate={setSelectedDateStr}
          records={records}
          streakStats={streakStats}
          mandatoryTasks={mandatoryTasks}
          optionalTasks={optionalTasks}
          rewardTasks={rewardTasks}
          microHabits={currentRecord.microHabits || []}
          note={currentRecord.note || ''}
          areaFilter={areaFilter}
          onChangeAreaFilter={setAreaFilter}
          rolloverInfo={rolloverInfo}
          onBringRolloverTasks={handleBringRolloverTasks}
          onDismissRolloverTasks={handleDismissRolloverTasks}
          allMandatoryDone={allMandatoryDone}
          completedMandatoryCount={completedMandatoryCount}
          completionRate={completionRate}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onSwitchToMobile={toggleViewMode}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenNewTask={handleOpenCreateTask}
          onOpenEditTask={handleOpenEditTask}
          onToggleTask={handleToggleTask}
          onToggleSubtask={handleToggleSubtask}
          onUpdateCounter={handleUpdateCounter}
          onDeleteTask={handleDeleteTask}
          onElevateToBrain={handleElevateToBrain}
          elevatedToBrain={currentRecord.elevatedToBrain || []}
          onDismissElevated={handleDismissElevated}
          onClaimReward={handleClaimReward}
          onToggleMicroHabit={handleToggleMicroHabit}
          onAddMicroHabit={handleAddMicroHabit}
          onRemoveMicroHabit={handleRemoveMicroHabit}
          onChangeNote={handleChangeNote}
          onPromoteNoteToBrain={handlePromoteNoteToBrain}
          onSyncDayWithTemplates={handleSyncDayWithTemplates}
          onResetToDefaults={handleResetToDefaults}
          onImportRecords={(imported) => {
            setRecords(imported);
            saveRecords(imported);
          }}
        />
      ) : (
        <div className="w-full max-w-md duo-widget-container rounded-[2.5rem] border-4 border-slate-800 p-4 sm:p-5 shadow-2xl my-auto relative z-10 animate-fadeIn space-y-4">
          <HeaderWidget
            currentDateStr={selectedDateStr}
            onSelectDate={setSelectedDateStr}
            streak={streakStats.currentStreak}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onOpenCalendar={() => setIsCalendarOpen(true)}
            onOpenSearch={() => setIsSearchOpen(true)}
            onOpenNewTask={handleOpenCreateTask}
            viewMode={viewMode}
            onToggleViewMode={toggleViewMode}
            completionRate={completionRate}
          />

          {/* Compact 7-day Week Strip */}
          <WeekStrip
            selectedDateStr={selectedDateStr}
            onSelectDate={setSelectedDateStr}
            records={records}
          />

          {/* Compact Rutinario micro-chips */}
          <RutinarioBar
            habits={currentRecord.microHabits || []}
            onToggleHabit={handleToggleMicroHabit}
            onAddHabit={handleAddMicroHabit}
            onRemoveHabit={handleRemoveMicroHabit}
          />

          {/* Jarvis Mascot */}
          <JarvisMascot
            completedMandatory={completedMandatoryCount}
            totalMandatory={mandatoryTasks.length}
            rewardsUnlocked={allMandatoryDone}
            streak={streakStats.currentStreak}
          />

          {/* Rollover Banner */}
          {rolloverInfo.tasks.length > 0 && rolloverInfo.sourceDate && (
            <div className="bg-indigo-950/50 border-2 border-indigo-500/40 rounded-2xl p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <History className="w-4 h-4 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-indigo-200 block truncate">
                    {rolloverInfo.tasks.length} pendiente{rolloverInfo.tasks.length > 1 ? 's' : ''} del{' '}
                    {format(parseISO(rolloverInfo.sourceDate), 'd MMM', { locale: es })}
                  </span>
                  <span className="text-[10px] text-indigo-300/75 block truncate">
                    {rolloverInfo.tasks.map((t) => t.title).join(', ')}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleBringRolloverTasks}
                  className="duo-btn-purple text-white text-[11px] font-black px-2.5 py-1 rounded-xl active:scale-95"
                >
                  Traer
                </button>
                <button
                  type="button"
                  onClick={handleDismissRolloverTasks}
                  className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-rose-950 text-slate-400 hover:text-rose-300"
                  title="Descartar estos pendientes viejos"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Area Filter Chips */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setAreaFilter('all');
              }}
              className={`px-2.5 py-1 rounded-xl text-[10px] font-black border shrink-0 ${
                areaFilter === 'all'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              Todas
            </button>
            {Object.values(TASK_AREAS).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setAreaFilter(a.id);
                }}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-black border shrink-0 ${
                  areaFilter === a.id
                    ? a.activeBtnClass
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                {a.tag}
              </button>
            ))}
          </div>

          {/* 1. OBLIGATORIAS */}
          <section>
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">
                  Tareas Obligatorias
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold bg-slate-800 text-cyan-300 px-2 py-0.5 rounded-full border border-slate-700">
                {completedMandatoryCount}/{mandatoryTasks.length} Listas
              </span>
            </div>

            <div className="space-y-2.5">
              {visibleMandatory.length === 0 ? (
                <div className="text-center py-5 border-2 border-dashed border-slate-800 rounded-2xl text-slate-500 text-xs">
                  Sin obligatorias para este filtro hoy.
                </div>
              ) : (
                visibleMandatory.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onToggle={handleToggleTask}
                    onToggleSubtask={handleToggleSubtask}
                    onUpdateCounter={handleUpdateCounter}
                    onDelete={handleDeleteTask}
                    onEdit={handleOpenEditTask}
                    onElevateToBrain={handleElevateToBrain}
                  />
                ))
              )}
            </div>
          </section>

          {/* 2. RECOMPENSAS */}
          <section>
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">
                  Recompensas & Ocio
                </h3>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-bold">
                {allMandatoryDone ? (
                  <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/40 flex items-center gap-1 animate-pulse">
                    <Zap className="w-3 h-3 fill-emerald-400" /> Desbloqueadas
                  </span>
                ) : (
                  <span className="bg-amber-500/15 text-amber-400/90 px-2 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Bloqueadas
                  </span>
                )}
              </div>
            </div>

            {!allMandatoryDone && mandatoryTasks.length > 0 && (
              <div className="mb-2 bg-gradient-to-r from-amber-950/40 to-slate-900 border border-amber-800/40 rounded-xl p-2.5 flex items-center gap-2 text-xs text-amber-200/90 font-medium">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0 text-amber-400">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <span>
                  Completa las <strong>obligatorias</strong> para liberar tus recompensas.
                </span>
              </div>
            )}

            <div className="space-y-2.5">
              {rewardTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  rewardsUnlocked={allMandatoryDone}
                  onToggle={handleToggleTask}
                  onClaimReward={handleClaimReward}
                  onDelete={handleDeleteTask}
                  onEdit={handleOpenEditTask}
                />
              ))}
            </div>
          </section>

          {/* 3. PENDIENTES & OPCIONALES */}
          <section>
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">
                  Pendientes del Día & Opcionales
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold bg-slate-800 text-purple-300 px-2 py-0.5 rounded-full border border-slate-700">
                {optionalTasks.filter((t) => t.completed).length}/{optionalTasks.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {visibleOptional.length === 0 ? (
                <div className="text-center py-5 border-2 border-dashed border-slate-800 rounded-2xl text-slate-500 text-xs">
                  Sin pendientes para este filtro hoy.
                </div>
              ) : (
                visibleOptional.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onToggle={handleToggleTask}
                    onToggleSubtask={handleToggleSubtask}
                    onUpdateCounter={handleUpdateCounter}
                    onDelete={handleDeleteTask}
                    onEdit={handleOpenEditTask}
                    onElevateToBrain={handleElevateToBrain}
                  />
                ))
              )}
            </div>
          </section>

          {/* Trail marker: Elevated to Cerebro on this day (mobile) */}
          {(currentRecord.elevatedToBrain || []).length > 0 && (
            <section className="bg-purple-950/25 border border-purple-500/35 rounded-2xl p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-purple-300">
                <Brain className="w-3.5 h-3.5" />
                <span>Elevadas a Cerebro ({(currentRecord.elevatedToBrain || []).length})</span>
              </div>
              <div className="flex flex-col gap-1">
                {(currentRecord.elevatedToBrain || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-[11px] font-bold bg-slate-900/90 border border-purple-700/40 text-purple-200 px-2.5 py-1 rounded-xl"
                  >
                    <span className="truncate">{item.title}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                        → {item.column}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDismissElevated(item.id)}
                        className="text-slate-500 hover:text-rose-400"
                        title="Quitar marca"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4. DIARIO / NOTA DEL DÍA (colapsable en móvil cuando está vacío) */}
          <DailyJournalBox
            dateStr={selectedDateStr}
            note={currentRecord.note || ''}
            onChangeNote={handleChangeNote}
            onPromoteToBrainNote={handlePromoteNoteToBrain}
            defaultCollapsed
          />

          <footer className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-bold flex-wrap gap-2">
            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500" />
              <span>Jarvis Habit Engine v1.1</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSyncDayWithTemplates}
                className="text-slate-400 hover:text-cyan-400 transition-colors"
              >
                🔄 Sincronizar
              </button>
              <button
                type="button"
                onClick={() => setIsCalendarOpen(true)}
                className="hover:text-cyan-400 transition-colors"
              >
                Histórico →
              </button>
            </div>
          </footer>
        </div>
      )}

      <PwaInstallBanner />

      <CalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        selectedDateStr={selectedDateStr}
        onSelectDate={setSelectedDateStr}
        records={records}
        streakStats={streakStats}
        onImportRecords={(imported) => {
          setRecords(imported);
          saveRecords(imported);
        }}
        onResetToDefaults={handleResetToDefaults}
      />

      <HistorySearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        records={records}
        onSelectDate={setSelectedDateStr}
      />

      <NewTaskModal
        isOpen={isNewTaskOpen}
        onClose={() => {
          setIsNewTaskOpen(false);
          setEditingTask(null);
        }}
        onSaveTask={handleSaveTask}
        initialTask={editingTask}
      />
    </div>
  );
}

export default App;
