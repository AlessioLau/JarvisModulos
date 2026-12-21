export type TaskCategory = 'mandatory' | 'optional' | 'reward';

export type TaskArea = 'send' | '3d' | 'facu' | 'proyectos' | 'salud' | 'personal';

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface MicroHabit {
  id: string;
  label: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  completed: boolean;
  icon: string; // key corresponding to an icon or emoji

  // For time or count-based tasks (e.g. "5hs estudio")
  hasCounter?: boolean;
  targetValue?: number;
  currentValue?: number;
  unit?: string;

  // For rewards
  rewardDuration?: string; // e.g. "3 hs"
  claimed?: boolean; // When the user taps to enjoy the reward

  // Day-of-week scheduling: 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb, 0=Dom
  // If undefined or empty (and not one-off), it runs every day
  activeDays?: number[];

  // One-off (non-repeating) task for a specific day
  isOneOff?: boolean;

  // Context / Area tag (#Send, #3D, #Facu, etc.)
  area?: TaskArea;

  // Optional subtasks checklist
  subtasks?: Subtask[];

  // Rollover origin tracking (brought from a previous day)
  rolledOverFrom?: string; // original YYYY-MM-DD
  rolloverCount?: number; // number of times carried forward
  rolloverDismissed?: boolean; // explicitly ignored/dismissed from future rollover prompts

  // Bidirectional live link to a ModuloCerebro BrainCard
  linkedCardId?: string;
}

export type BrainTargetColumn = 'urgente' | 'planificar' | 'delegar' | 'recordatorio';

export interface ElevatedBrainRecord {
  id: string;
  cardId: string;
  title: string;
  column: BrainTargetColumn;
  area?: TaskArea;
  elevatedAt: string; // HH:mm
}

export interface DayRecord {
  date: string; // ISO 'YYYY-MM-DD'
  tasks: Task[];
  microHabits?: MicroHabit[];
  note?: string; // Brain Dump / Diario del día
  elevatedToBrain?: ElevatedBrainRecord[]; // Trail markers of tasks elevated to Cerebro on this day
  mandatoryCompleted: boolean;
  allMandatoryCount: number;
  completedMandatoryCount: number;
  optionalCount: number;
  completedOptionalCount: number;
  unlockedRewards: boolean;
}

export interface StreakStats {
  currentStreak: number;
  bestStreak: number;
  totalCompletedDays: number;
  lastActiveDate: string | null;
}

export type ViewMode = 'widget' | 'expanded';
