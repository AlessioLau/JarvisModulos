import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FOCUS_CATEGORIES,
  FocusCategory,
  FocusSession,
  creditStudyMinutesToCalendario,
  getTodayFocusTotals
} from '../utils/hubExtrasStorage';
import {
  Play,
  Pause,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
  X,
  Timer,
  Waves,
  CheckCircle2,
  Minimize2,
  CalendarDays,
  Trash2
} from 'lucide-react';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

const LIVE_FOCUS_STORAGE_KEY = 'jarvis_focus_live_v1';

interface LiveFocusSnapshot {
  date: string; // YYYY-MM-DD
  category: FocusCategory;
  timerMode: 'stopwatch' | 'countdown';
  countdownTargetMin: number;
  accumulatedSeconds: number; // Seconds accumulated prior to the current running stretch
  startedAtMs: number | null; // Wall-clock timestamp when Play was pressed (null when paused)
  // Legacy compatibility fields
  elapsedSeconds?: number;
  running?: boolean;
  updatedAtMs?: number;
}

const computeLiveElapsed = (
  accumulatedSeconds: number,
  startedAtMs: number | null,
  timerMode: 'stopwatch' | 'countdown',
  countdownTargetMin: number,
  nowMs: number = Date.now()
): number => {
  const delta =
    startedAtMs !== null ? Math.max(0, Math.floor((nowMs - startedAtMs) / 1000)) : 0;
  const total = accumulatedSeconds + delta;
  return timerMode === 'countdown' ? Math.min(countdownTargetMin * 60, total) : total;
};

const loadLiveFocusSnapshot = (): LiveFocusSnapshot | null => {
  try {
    const raw = localStorage.getItem(LIVE_FOCUS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveFocusSnapshot>;
    if (!parsed || typeof parsed.date !== 'string') return null;

    const timerMode = parsed.timerMode === 'countdown' ? 'countdown' : 'stopwatch';
    const countdownTargetMin =
      typeof parsed.countdownTargetMin === 'number' ? parsed.countdownTargetMin : 50;

    // Support both new wall-clock format (accumulatedSeconds + startedAtMs) and legacy snapshot
    const accumulatedSeconds =
      typeof parsed.accumulatedSeconds === 'number'
        ? Math.max(0, parsed.accumulatedSeconds)
        : typeof parsed.elapsedSeconds === 'number'
        ? Math.max(0, parsed.elapsedSeconds)
        : 0;

    const startedAtMs =
      parsed.startedAtMs !== undefined
        ? parsed.startedAtMs
        : parsed.running && typeof parsed.updatedAtMs === 'number'
        ? parsed.updatedAtMs
        : null;

    return {
      date: parsed.date,
      category: parsed.category || 'estudio',
      timerMode,
      countdownTargetMin,
      accumulatedSeconds,
      startedAtMs,
      updatedAtMs: parsed.updatedAtMs
    };
  } catch {
    return null;
  }
};

interface FocusTimerWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  sessions: FocusSession[];
  onLogSession: (session: FocusSession) => void;
  onDeleteSession?: (sessionId: string) => void;
  onCalendarCredited?: () => void;
}

type NoiseMode = 'off' | 'washer' | 'rain';

export const FocusTimerWidget: React.FC<FocusTimerWidgetProps> = ({
  isOpen,
  onClose,
  onOpen,
  sessions,
  onLogSession,
  onDeleteSession,
  onCalendarCredited
}) => {
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const [panelTab, setPanelTab] = useState<'timer' | 'history'>('timer');

  const initialSnap = useRef<LiveFocusSnapshot | null>(loadLiveFocusSnapshot());
  const isSameDaySnap = initialSnap.current?.date === todayStr;

  const [category, setCategory] = useState<FocusCategory>(
    isSameDaySnap && initialSnap.current ? initialSnap.current.category : 'estudio'
  );
  const [timerMode, setTimerMode] = useState<'stopwatch' | 'countdown'>(
    isSameDaySnap && initialSnap.current ? initialSnap.current.timerMode : 'stopwatch'
  );
  const [countdownTargetMin, setCountdownTargetMin] = useState(
    isSameDaySnap && initialSnap.current ? initialSnap.current.countdownTargetMin : 50
  );
  const [accumulatedSeconds, setAccumulatedSeconds] = useState<number>(() => {
    if (!isSameDaySnap || !initialSnap.current) return 0;
    const snap = initialSnap.current;
    // If countdown already finished while app was closed, lock at target
    if (snap.timerMode === 'countdown' && snap.startedAtMs !== null) {
      const total = computeLiveElapsed(
        snap.accumulatedSeconds,
        snap.startedAtMs,
        snap.timerMode,
        snap.countdownTargetMin
      );
      if (total >= snap.countdownTargetMin * 60) return snap.countdownTargetMin * 60;
    }
    return snap.accumulatedSeconds;
  });

  const [startedAtMs, setStartedAtMs] = useState<number | null>(() => {
    if (!isSameDaySnap || !initialSnap.current) return null;
    const snap = initialSnap.current;
    if (snap.timerMode === 'countdown' && snap.startedAtMs !== null) {
      const total = computeLiveElapsed(
        snap.accumulatedSeconds,
        snap.startedAtMs,
        snap.timerMode,
        snap.countdownTargetMin
      );
      if (total >= snap.countdownTargetMin * 60) return null;
    }
    return snap.startedAtMs;
  });

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => {
    if (!isSameDaySnap || !initialSnap.current) return 0;
    const snap = initialSnap.current;
    return computeLiveElapsed(
      snap.accumulatedSeconds,
      snap.startedAtMs,
      snap.timerMode,
      snap.countdownTargetMin
    );
  });

  const running = startedAtMs !== null;
  const [toast, setToast] = useState<string | null>(null);
  const rolledOverPrevDayRef = useRef(false);

  // If there was an unsaved counter from a previous day, archive it automatically into that day's history
  useEffect(() => {
    if (rolledOverPrevDayRef.current) return;
    rolledOverPrevDayRef.current = true;
    const snap = initialSnap.current;
    if (snap && snap.date !== todayStr) {
      const endOfPrevDayMs = snap.updatedAtMs || Date.now();
      const prevTotal = computeLiveElapsed(
        snap.accumulatedSeconds,
        snap.startedAtMs,
        snap.timerMode,
        snap.countdownTargetMin,
        endOfPrevDayMs
      );
      if (prevTotal >= 60) {
        onLogSession({
          id: `foc-auto-${Date.now()}`,
          date: snap.date,
          category: snap.category,
          minutes: Math.round(prevTotal / 60),
          note: 'Guardado automático al cambiar de día',
          createdAt: new Date(endOfPrevDayMs).toISOString()
        });
      }
    }
  }, [todayStr, onLogSession]);

  // Persist wall-clock anchor (accumulatedSeconds + startedAtMs) ONLY when state changes — never overwritten by throttled ticks!
  useEffect(() => {
    const snap: LiveFocusSnapshot = {
      date: format(new Date(), 'yyyy-MM-dd'),
      category,
      timerMode,
      countdownTargetMin,
      accumulatedSeconds,
      startedAtMs,
      updatedAtMs: Date.now()
    };
    try {
      localStorage.setItem(LIVE_FOCUS_STORAGE_KEY, JSON.stringify(snap));
    } catch {
      // ignore storage quota errors
    }
  }, [category, timerMode, countdownTargetMin, accumulatedSeconds, startedAtMs]);

  // Group all saved sessions by day (descending) for the "Por Día" history tab
  const dailyHistory = useMemo(() => {
    const map = new Map<
      string,
      { date: string; totalMinutes: number; byCategory: Record<FocusCategory, number>; sessions: FocusSession[] }
    >();

    for (const s of sessions) {
      let entry = map.get(s.date);
      if (!entry) {
        entry = {
          date: s.date,
          totalMinutes: 0,
          byCategory: { estudio: 0, laburo: 0, proyectos: 0, '3d': 0, chill: 0 },
          sessions: []
        };
        map.set(s.date, entry);
      }
      entry.totalMinutes += s.minutes;
      entry.byCategory[s.category] = (entry.byCategory[s.category] || 0) + s.minutes;
      entry.sessions.push(s);
    }

    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [sessions]);

  const formatDayLabel = (dateStr: string) => {
    try {
      const d = parseISO(dateStr);
      if (isToday(d)) return 'Hoy';
      if (isYesterday(d)) return 'Ayer';
      return format(d, "EEE d 'de' MMM", { locale: es });
    } catch {
      return dateStr;
    }
  };

  // Web Audio White Noise / Lavadora Engine
  const [noiseMode, setNoiseMode] = useState<NoiseMode>('off');
  const [volume, setVolume] = useState(0.35);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const lfoNodeRef = useRef<OscillatorNode | null>(null);

  // Wall-clock timer sync: always calculates true elapsed time from Date.now() - startedAtMs
  // Works reliably even if Android/iOS freezes the PWA tab in background without audio!
  useEffect(() => {
    if (startedAtMs === null) {
      setElapsedSeconds(accumulatedSeconds);
      return;
    }

    const syncNow = () => {
      const next = computeLiveElapsed(
        accumulatedSeconds,
        startedAtMs,
        timerMode,
        countdownTargetMin
      );
      setElapsedSeconds(next);

      if (timerMode === 'countdown' && next >= countdownTargetMin * 60) {
        setAccumulatedSeconds(countdownTargetMin * 60);
        setStartedAtMs(null);
        playFinishChime();
      }
    };

    // Sync immediately on mount/resume and every 500ms while foregrounded
    syncNow();
    const id = window.setInterval(syncNow, 500);

    // Immediately resync the exact millisecond the user returns to the PWA or unlocks the phone
    const handleWake = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };
    document.addEventListener('visibilitychange', handleWake);
    window.addEventListener('focus', syncNow);
    window.addEventListener('pageshow', syncNow);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', handleWake);
      window.removeEventListener('focus', syncNow);
      window.removeEventListener('pageshow', syncNow);
    };
  }, [accumulatedSeconds, startedAtMs, timerMode, countdownTargetMin]);

  const handleToggleRunning = () => {
    if (startedAtMs !== null) {
      // Pausing: freeze true wall-clock elapsed into accumulatedSeconds
      const frozen = computeLiveElapsed(
        accumulatedSeconds,
        startedAtMs,
        timerMode,
        countdownTargetMin
      );
      setAccumulatedSeconds(frozen);
      setElapsedSeconds(frozen);
      setStartedAtMs(null);
    } else {
      // Starting / Resuming: if countdown already ended, reset first
      if (timerMode === 'countdown' && accumulatedSeconds >= countdownTargetMin * 60) {
        setAccumulatedSeconds(0);
        setElapsedSeconds(0);
      }
      setStartedAtMs(Date.now());
    }
  };

  const resetTimer = () => {
    setStartedAtMs(null);
    setAccumulatedSeconds(0);
    setElapsedSeconds(0);
  };

  // Manage Web Audio noise lifecycle
  const stopNoiseEngine = () => {
    try {
      sourceNodeRef.current?.stop();
    } catch {
      // already stopped
    }
    try {
      lfoNodeRef.current?.stop();
    } catch {
      // already stopped
    }
    sourceNodeRef.current = null;
    lfoNodeRef.current = null;
  };

  useEffect(() => {
    stopNoiseEngine();
    if (noiseMode === 'off') return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    // Create 4-second looping warm Brownian noise buffer
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 3.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = noiseMode === 'washer' ? 310 : 880;
    filter.Q.value = noiseMode === 'washer' ? 1.2 : 0.6;

    const modGain = ctx.createGain();
    modGain.gain.value = 1.0;

    // Gentle rhythmic washing machine drum modulation
    if (noiseMode === 'washer') {
      const lfo = ctx.createOscillator();
      const lfoDepth = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.42; // gentle ~2.4s rotation hum
      lfoDepth.gain.value = 0.16;
      lfo.connect(lfoDepth);
      lfoDepth.connect(modGain.gain);
      lfo.start();
      lfoNodeRef.current = lfo;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = volume;
    gainNodeRef.current = masterGain;

    noise.connect(filter);
    filter.connect(modGain);
    modGain.connect(masterGain);
    masterGain.connect(ctx.destination);
    noise.start();

    sourceNodeRef.current = noise;

    return () => {
      stopNoiseEngine();
    };
  }, [noiseMode]);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      stopNoiseEngine();
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const playFinishChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.18);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.36);
      g.gain.setValueAtTime(0.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.9);
    } catch {
      // ignore
    }
  };

  const displaySeconds =
    timerMode === 'countdown'
      ? Math.max(0, countdownTargetMin * 60 - elapsedSeconds)
      : elapsedSeconds;

  const hh = Math.floor(displaySeconds / 3600);
  const mm = Math.floor((displaySeconds % 3600) / 60);
  const ss = displaySeconds % 60;
  const formattedTime =
    hh > 0
      ? `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
      : `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

  const todayTotals = getTodayFocusTotals(sessions);
  const totalMinutesToday = Object.values(todayTotals).reduce((a, b) => a + b, 0);

  const handleSaveSession = (manualMinutes?: number) => {
    const exactElapsed = computeLiveElapsed(
      accumulatedSeconds,
      startedAtMs,
      timerMode,
      countdownTargetMin
    );
    const mins = manualMinutes ?? Math.max(1, Math.round(exactElapsed / 60));
    if (mins < 1) return;

    const newSession: FocusSession = {
      id: `foc-${Date.now()}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      category,
      minutes: mins,
      createdAt: new Date().toISOString()
    };
    onLogSession(newSession);

    let msg = `✓ +${mins} min guardados en ${
      FOCUS_CATEGORIES.find((c) => c.id === category)?.label || category
    }`;

    if (category === 'estudio' && mins >= 15) {
      const credited = creditStudyMinutesToCalendario(mins);
      if (credited) {
        msg += ' • Sumado a tu meta de Estudio en Rutina 📚';
        onCalendarCredited?.();
      }
    }

    resetTimer();
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Minimized floating indicator if running or noise active while panel is closed
  if (!isOpen) {
    if (!running && noiseMode === 'off' && elapsedSeconds === 0) return null;
    return (
      <button
        type="button"
        onClick={onOpen}
        className="fixed bottom-4 right-4 z-50 bg-slate-900/95 hover:bg-slate-800 border-2 border-cyan-500/60 shadow-2xl rounded-2xl px-3.5 py-2 flex items-center gap-2.5 text-xs font-black text-white transition-all hover:scale-105"
      >
        <span className={`w-2.5 h-2.5 rounded-full ${running ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'}`} />
        <span className="font-mono text-cyan-300">{formattedTime}</span>
        {noiseMode !== 'off' && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/30 text-indigo-200 border border-indigo-500/50">
            {noiseMode === 'washer' ? '🌀 Lavadora' : '🌧️ Lluvia'}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed bottom-3 right-3 left-3 sm:left-auto sm:w-[390px] z-50 bg-slate-900/98 backdrop-blur-xl border-2 border-cyan-500/50 rounded-3xl shadow-2xl p-4 flex flex-col gap-3.5 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 flex items-center justify-center">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Foco & Ruido de Lavadora
            </h3>
            <p className="text-[10px] font-bold text-slate-400">
              Hoy acumulado: {(totalMinutesToday / 60).toFixed(1)} hs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800 mr-1">
            <button
              type="button"
              onClick={() => setPanelTab('timer')}
              className={`px-2 py-1 rounded-lg text-[10px] font-black transition-colors ${
                panelTab === 'timer'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Timer
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('history')}
              className={`px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 transition-colors ${
                panelTab === 'history'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarDays className="w-3 h-3" />
              <span>Por Día</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
            title="Minimizar (el timer y el sonido siguen andando)"
          >
            {running || noiseMode !== 'off' ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <X className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {toast && (
        <div className="bg-emerald-950/90 border border-emerald-500/60 text-emerald-200 text-[11px] font-bold px-3 py-2 rounded-xl flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {panelTab === 'history' ? (
        <div className="flex flex-col gap-2.5 max-h-[360px] overflow-y-auto pr-0.5">
          {dailyHistory.length === 0 ? (
            <div className="text-center py-8 bg-slate-950/70 border border-dashed border-slate-800 rounded-2xl text-xs font-bold text-slate-500">
              Todavía no guardaste sesiones de foco. Cada sesión que guardes se agrupa automáticamente por fecha acá.
            </div>
          ) : (
            dailyHistory.map((day) => (
              <div
                key={day.date}
                className="bg-slate-950/85 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-white capitalize">
                      {formatDayLabel(day.date)}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{day.date}</span>
                  </div>
                  <span className="text-xs font-mono font-black px-2 py-0.5 rounded-lg bg-cyan-950/80 text-cyan-300 border border-cyan-700/60">
                    {(day.totalMinutes / 60).toFixed(1)} hs ({day.totalMinutes}m)
                  </span>
                </div>

                {/* Category summary pills for this day */}
                <div className="flex items-center gap-1 flex-wrap">
                  {FOCUS_CATEGORIES.map((c) => {
                    const mins = day.byCategory[c.id] || 0;
                    if (mins === 0) return null;
                    return (
                      <span
                        key={c.id}
                        className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-lg border ${c.badgeClass}`}
                      >
                        {c.emoji} {c.label}: {(mins / 60).toFixed(1)}h
                      </span>
                    );
                  })}
                </div>

                {/* Individual sessions with optional delete */}
                {onDeleteSession && (
                  <div className="pt-1.5 border-t border-slate-800/80 space-y-1">
                    {day.sessions.map((s) => {
                      const meta = FOCUS_CATEGORIES.find((c) => c.id === s.category);
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between text-[10px] text-slate-400 font-semibold"
                        >
                          <span className="truncate">
                            {meta?.emoji} {meta?.label} •{' '}
                            <strong className="font-mono text-slate-200">{s.minutes} min</strong>
                            {s.createdAt ? ` (${s.createdAt.slice(11, 16)})` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(s.id)}
                            className="p-0.5 text-slate-600 hover:text-rose-400"
                            title="Borrar sesión"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <>

      {/* Category Pills */}
      <div className="flex items-center gap-1 flex-wrap">
        {FOCUS_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-black border transition-all ${
              category === c.id
                ? `${c.badgeClass} scale-[1.03]`
                : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-200'
            }`}
          >
            {c.emoji} {c.label}
          </button>
        ))}
      </div>

      {/* Mode Switch + Big Clock */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 flex flex-col items-center gap-3">
        <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setTimerMode('stopwatch');
              resetTimer();
            }}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
              timerMode === 'stopwatch'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Cronómetro
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerMode('countdown');
              resetTimer();
            }}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
              timerMode === 'countdown'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Bloque fijo
          </button>
        </div>

        {timerMode === 'countdown' && !running && elapsedSeconds === 0 && (
          <div className="flex items-center gap-1.5">
            {[25, 50, 60, 90].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setCountdownTargetMin(m)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border ${
                  countdownTargetMin === m
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        )}

        <div className="text-4xl font-mono font-black tracking-tight text-white">
          {formattedTime}
        </div>

        <div className="flex items-center gap-2 w-full">
          <button
            type="button"
            onClick={handleToggleRunning}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
              running
                ? 'bg-amber-500 text-slate-950'
                : 'duo-btn-cyan text-slate-950'
            }`}
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pausar' : elapsedSeconds > 0 ? 'Seguir' : 'Arrancar'}</span>
          </button>

          {elapsedSeconds >= 30 && (
            <button
              type="button"
              onClick={() => handleSaveSession()}
              className="px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1"
              title="Guardar sesión y acreditar horas"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
          )}

          {elapsedSeconds > 0 && (
            <button
              type="button"
              onClick={resetTimer}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Reiniciar"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick manual log */}
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold pt-1">
          <span>Carga rápida:</span>
          {[30, 60].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleSaveSession(m)}
              className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-mono"
            >
              +{m}m
            </button>
          ))}
        </div>
      </div>

      {/* White Noise / Washing Machine Panel */}
      <div className="bg-indigo-950/35 border border-indigo-500/35 rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black text-indigo-200 flex items-center gap-1.5">
            <Waves className="w-4 h-4 text-indigo-400" />
            <span>Ambiente Sonoro (Offline)</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setNoiseMode((m) => (m === 'washer' ? 'off' : 'washer'))}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-all ${
                noiseMode === 'washer'
                  ? 'bg-indigo-500 text-white border-indigo-400'
                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              🌀 Lavadora
            </button>
            <button
              type="button"
              onClick={() => setNoiseMode((m) => (m === 'rain' ? 'off' : 'rain'))}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-all ${
                noiseMode === 'rain'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              🌧️ Lluvia
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNoiseMode((m) => (m === 'off' ? 'washer' : 'off'))}
            className="text-indigo-300 hover:text-white"
            title={noiseMode === 'off' ? 'Activar lavadora' : 'Silenciar'}
          >
            {noiseMode === 'off' ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0.05}
            max={0.8}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1 accent-indigo-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
          <span className="text-[10px] font-mono font-bold text-slate-400 w-8 text-right">
            {Math.round((volume / 0.8) * 100)}%
          </span>
        </div>
      </div>

      {/* Today's breakdown strip */}
      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-800/80">
        {FOCUS_CATEGORIES.map((c) => {
          const mins = todayTotals[c.id] || 0;
          if (mins === 0) return null;
          return (
            <span
              key={c.id}
              className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-lg border ${c.badgeClass}`}
            >
              {c.emoji} {(mins / 60).toFixed(1)}h
            </span>
          );
        })}
        {totalMinutesToday === 0 && (
          <span className="text-[10px] font-bold text-slate-500">
            Sin sesiones registradas hoy todavía — dale Play para arrancar.
          </span>
        )}
      </div>
        </>
      )}
    </div>
  );
};
