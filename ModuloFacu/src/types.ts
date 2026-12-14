export type FacuStatus = 'cursando' | 'regular' | 'final' | 'aprobada';

export interface SubjectGrade {
  id: string;
  label: string; // e.g. "Parcial 1", "TP Integrador", "Final"
  score: number; // 1..10
  date?: string; // YYYY-MM-DD
}

export interface SubjectLink {
  id: string;
  label: string; // e.g. "Drive Apuntes", "Clases YouTube"
  url: string;
}

export interface FacuSubject {
  id: string;
  code: string;
  name: string;
  yearLevel?: number; // 1..5
  status: FacuStatus;
  classesDone: number;
  classesTotal: number;
  nextExamDate?: string; // YYYY-MM-DD
  nextExamLabel?: string;
  notes?: string;
  grades: SubjectGrade[];
  links: SubjectLink[];
  correlatives?: string; // e.g. "Habilita AM2, F2"
}

export type ScheduleDay = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab';

export interface ClassScheduleSlot {
  id: string;
  day: ScheduleDay;
  startTime: string; // "18:30"
  endTime: string; // "21:30"
  subjectCode: string;
  room?: string; // "Aula 204 / Virtual"
}

export interface FacuState {
  careerName: string;
  totalCareerSubjects: number;
  subjects: FacuSubject[];
  schedule: ClassScheduleSlot[];
}

export type FacuTab = 'subjects' | 'schedule' | 'career';
