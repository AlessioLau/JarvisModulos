import React from 'react';
import { DayRecord } from '../types';
import {
  startOfWeek,
  eachDayOfInterval,
  addDays,
  format,
  parseISO,
  isToday
} from 'date-fns';
import { Flame, NotebookPen } from 'lucide-react';
import { sound } from '../utils/sound';

interface WeekStripProps {
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
  records: Record<string, DayRecord>;
}

const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export const WeekStrip: React.FC<WeekStripProps> = ({
  selectedDateStr,
  onSelectDate,
  records
}) => {
  const selectedDate = parseISO(selectedDateStr);
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const days = eachDayOfInterval({
    start: weekStart,
    end: addDays(weekStart, 6)
  });

  return (
    <div className="grid grid-cols-7 gap-1.5">
      {days.map((day, idx) => {
        const dStr = format(day, 'yyyy-MM-dd');
        const rec = records[dStr];
        const isSelected = dStr === selectedDateStr;
        const today = isToday(day);
        const isCompleted = rec?.mandatoryCompleted;
        const hasNote = Boolean(rec?.note && rec.note.trim().length > 0);
        const hasProgress = rec && !isCompleted && rec.completedMandatoryCount > 0;

        return (
          <button
            key={dStr}
            type="button"
            onClick={() => {
              sound.playClick();
              onSelectDate(dStr);
            }}
            className={`py-1.5 px-1 rounded-2xl flex flex-col items-center gap-0.5 border-2 transition-all active:scale-95 relative ${
              isSelected
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-duo-cyan font-black'
                : today
                ? 'bg-slate-900 border-cyan-500/50 text-cyan-300 hover:bg-slate-800'
                : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <span className="text-[10px] font-black leading-none opacity-80">
              {DAY_LETTERS[idx]}
            </span>
            <span className="text-xs font-mono font-black leading-tight">
              {format(day, 'd')}
            </span>

            {/* Indicators */}
            <div className="h-3 flex items-center justify-center gap-0.5">
              {isCompleted ? (
                <Flame
                  className={`w-3 h-3 ${
                    isSelected ? 'text-slate-950 fill-slate-950' : 'text-amber-400 fill-amber-400'
                  }`}
                />
              ) : hasProgress ? (
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isSelected ? 'bg-slate-950' : 'bg-cyan-400'
                  }`}
                />
              ) : null}

              {hasNote && (
                <NotebookPen
                  className={`w-2.5 h-2.5 ${isSelected ? 'text-slate-900' : 'text-indigo-400'}`}
                />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};
