import React, { useState, useEffect, useRef } from 'react';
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
  Minimize2
} from 'lucide-react';
import { format } from 'date-fns';

interface FocusTimerWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  sessions: FocusSession[];
  onLogSession: (session: FocusSession) => void;
  onCalendarCredited?: () => void;
}

type NoiseMode = 'off' | 'washer' | 'rain';

export const FocusTimerWidget: React.FC<FocusTimerWidgetProps> = ({
  isOpen,
  onClose,
  onOpen,
  sessions,
  onLogSession,
  onCalendarCredited
}) => {
  const [category, setCategory] = useState<FocusCategory>('estudio');
  const [timerMode, setTimerMode] = useState<'stopwatch' | 'countdown'>('stopwatch');
  const [countdownTargetMin, setCountdownTargetMin] = useState(50);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Web Audio White Noise / Lavadora Engine
  const [noiseMode, setNoiseMode] = useState<NoiseMode>('off');
  const [volume, setVolume] = useState(0.35);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const lfoNodeRef = useRef<OscillatorNode | null>(null);

  // Tick timer
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (timerMode === 'countdown' && next >= countdownTargetMin * 60) {
          setRunning(false);
          playFinishChime();
          return countdownTargetMin * 60;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, timerMode, countdownTargetMin]);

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
    const mins = manualMinutes ?? Math.max(1, Math.round(elapsedSeconds / 60));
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

    setRunning(false);
    setElapsedSeconds(0);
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
              setRunning(false);
              setElapsedSeconds(0);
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
              setRunning(false);
              setElapsedSeconds(0);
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
            onClick={() => setRunning((r) => !r)}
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
              onClick={() => {
                setRunning(false);
                setElapsedSeconds(0);
              }}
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
    </div>
  );
};
