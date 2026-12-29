import {
  calculateStreak,
  getSavedRecords,
  getTaskTemplates,
  getMicroHabitTemplates,
  getTodayKey,
  createDayRecordFromTemplate,
  seedInitialHistoryIfEmpty
} from '../../ModuloCalendario/src/utils/storage';
import { loadFinanceState, getCurrentMonthKey } from '../../ModuloFinanzas/src/utils/storage';
import { convertAmount, formatMoney } from '../../ModuloFinanzas/src/utils/currency';
import { loadBrainState } from '../../ModuloCerebro/src/utils/storage';
import { FARM3D_STORAGE_KEY, loadFarm3DState } from '../../Modulo3D/src/storage';
import { HEALTH_STORAGE_KEY, loadHealthState } from '../../ModuloSalud/src/storage';
import { DayOfWeekKey } from '../../ModuloSalud/src/types';
import {
  FACU_STORAGE_KEY,
  calculateCareerAverage,
  loadFacuState
} from '../../ModuloFacu/src/storage';
import {
  PROJECTS_STORAGE_KEY,
  loadProjectsState
} from '../../ModuloProyectos/src/storage';
import { KNOWLEDGE_STORAGE_KEY, loadKnowledgeState } from '../knowledge/engine';
import {
  HUB_EXTRAS_STORAGE_KEY,
  getTodayFocusTotals,
  loadHubExtras
} from './hubExtrasStorage';
import { ENABLED_MODULES_STORAGE_KEY } from './moduleRegistry';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';

export interface HubTelemetry {
  calendar: {
    streak: number;
    bestStreak: number;
    mandatoryDone: number;
    mandatoryTotal: number;
    rewardsUnlocked: boolean;
    microDone: number;
    microTotal: number;
  };
  finance: {
    balanceFormatted: string;
    balanceNegative: boolean;
    savingsFormatted: string;
    exceededBudgets: number;
    pendingBills: number;
    displayCurrency: 'ARS' | 'USD';
    exchangeRate: number;
  };
  brain: {
    urgentCount: number;
    totalOpenCards: number;
    notesCount: number;
  };
  farm3d: {
    printersPrinting: number;
    printersTotal: number;
    printersMaintenance: number;
    activeOrders3D: number;
    lowStockCount: number;
  };
  knowledge: {
    blocksCount: number;
    topicsCount: number;
    linksCount: number;
  };
  health: {
    todayLunch: string;
    todayDinner: string;
    pendingShopping: number;
    lowDoseAlerts: number;
    pendingAppointments: number;
  };
  facu: {
    subjectsCount: number;
    approvedCount: number;
    finalCount: number;
    average: number | null;
    nextExamText: string | null;
  };
  proyectos: {
    inFocus: number;
    wipLimit: number;
    totalActive: number;
    openBugs: number;
    topProjectName: string | null;
    topNextStep: string | null;
  };
  extras: {
    focusMinutesToday: number;
  };
}

export const readHubTelemetry = (): HubTelemetry => {
  // 1. Calendar telemetry
  seedInitialHistoryIfEmpty();
  const records = getSavedRecords();
  const templates = getTaskTemplates();
  const microLabels = getMicroHabitTemplates();
  const todayKey = getTodayKey();
  const todayRec =
    records[todayKey] || createDayRecordFromTemplate(todayKey, templates, microLabels);
  const streakStats = calculateStreak(records);

  const mandatory = todayRec.tasks.filter((t) => t.category === 'mandatory');
  const mandatoryDone = mandatory.filter((t) => t.completed).length;
  const micro = todayRec.microHabits || [];

  // 2. Finance telemetry
  const fin = loadFinanceState();
  const currentMonth = getCurrentMonthKey();
  const monthTxs = fin.transactions.filter((t) => t.date.startsWith(currentMonth));

  const income = monthTxs
    .filter((t) => t.type === 'income')
    .reduce(
      (sum, t) => sum + convertAmount(t.amount, t.currency, fin.displayCurrency, fin.exchangeRate),
      0
    );

  const expense = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce(
      (sum, t) => sum + convertAmount(t.amount, t.currency, fin.displayCurrency, fin.exchangeRate),
      0
    );

  const balance = income - expense;

  const savingsTotal = fin.goals.reduce(
    (sum, g) =>
      sum + convertAmount(g.currentAmount, g.currency, fin.displayCurrency, fin.exchangeRate),
    0
  );

  let exceededBudgets = 0;
  for (const b of fin.budgets) {
    const spent = monthTxs
      .filter((t) => t.type === 'expense' && t.category === b.category)
      .reduce(
        (sum, t) => sum + convertAmount(t.amount, t.currency, b.currency, fin.exchangeRate),
        0
      );
    if (b.limitAmount > 0 && spent >= b.limitAmount) exceededBudgets++;
  }

  const pendingBills =
    fin.subscriptions.filter((s) => !s.paidMonths.includes(currentMonth)).length +
    fin.installments.filter(
      (p) => p.paidInstallments < p.totalInstallments && !p.paidMonths.includes(currentMonth)
    ).length;

  // 3. Brain telemetry
  const brain = loadBrainState();
  const openCards = brain.cards.filter((c) => !c.completed);
  const urgentCount = openCards.filter((c) => c.column === 'urgente').length;

  // 3B. 3D Farm telemetry
  const farm3d = loadFarm3DState();
  const printersPrinting = farm3d.printers.filter((p) => p.status === 'printing').length;
  const printersMaintenance = farm3d.printers.filter((p) => p.status === 'maintenance').length;
  const activeOrders3D = farm3d.orders3d.filter((o) => o.stage !== 'listo').length;
  const lowStockCount = farm3d.filamentStock.filter(
    (f) => f.gramsRemaining <= f.lowThreshold
  ).length;

  // 4. Knowledge Graph telemetry
  const knowledge = loadKnowledgeState();

  // 5. Health & Meals telemetry
  const health = loadHealthState();
  const dayMap: DayOfWeekKey[] = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  const todayDayKey = dayMap[new Date().getDay()];
  const todayMeals = health.meals[todayDayKey];
  const pendingShopping = health.shoppingList.filter((i) => !i.checked).length;
  const lowDoseAlerts = health.medications.filter(
    (m) => m.dosesRemaining <= m.alertThreshold
  ).length;
  const pendingAppointments = health.appointments.filter((a) => !a.completed).length;

  // 6. Focus & Facu telemetry
  const extras = loadHubExtras();
  const focusTotals = getTodayFocusTotals(extras.focusSessions);
  const focusMinutesToday = Object.values(focusTotals).reduce((a, b) => a + b, 0);

  const facu = loadFacuState();
  const facuAvg = calculateCareerAverage(facu.subjects);
  const approvedCount = facu.subjects.filter((s) => s.status === 'aprobada').length;
  const finalCount = facu.subjects.filter((s) => s.status === 'final').length;

  const todayDate = new Date();
  let nextExamText: string | null = null;
  let minDays = Number.POSITIVE_INFINITY;
  for (const sub of facu.subjects) {
    if (sub.status === 'aprobada' || !sub.nextExamDate) continue;
    try {
      const diff = differenceInCalendarDays(parseISO(sub.nextExamDate), todayDate);
      if (diff >= 0 && diff < minDays) {
        minDays = diff;
        nextExamText = `${sub.code}: ${diff === 0 ? 'HOY' : `en ${diff}d`}`;
      }
    } catch {
      // ignore invalid date
    }
  }

  // 7. Tech Projects telemetry
  const proyectos = loadProjectsState();
  const focusedProjects = proyectos.projects.filter((p) => p.status === 'en_foco');
  const activeProjects = proyectos.projects.filter((p) => p.status !== 'archivado');
  const openBugs = proyectos.projects.reduce(
    (sum, p) => sum + p.items.filter((i) => i.kind === 'bug' && !i.done).length,
    0
  );
  const topProject =
    focusedProjects.find((p) => p.nextStep.trim().length > 0) || focusedProjects[0] || null;

  return {
    calendar: {
      streak: streakStats.currentStreak,
      bestStreak: streakStats.bestStreak,
      mandatoryDone,
      mandatoryTotal: mandatory.length,
      rewardsUnlocked: mandatory.length > 0 && mandatoryDone === mandatory.length,
      microDone: micro.filter((m) => m.done).length,
      microTotal: micro.length
    },
    finance: {
      balanceFormatted: formatMoney(balance, fin.displayCurrency),
      balanceNegative: balance < 0,
      savingsFormatted: formatMoney(savingsTotal, fin.displayCurrency, true),
      exceededBudgets,
      pendingBills,
      displayCurrency: fin.displayCurrency,
      exchangeRate: fin.exchangeRate
    },
    brain: {
      urgentCount,
      totalOpenCards: openCards.length,
      notesCount: brain.notes.length
    },
    farm3d: {
      printersPrinting,
      printersTotal: farm3d.printers.length,
      printersMaintenance,
      activeOrders3D,
      lowStockCount
    },
    knowledge: {
      blocksCount: knowledge.blocks.length,
      topicsCount: knowledge.topics.length,
      linksCount: knowledge.links.length
    },
    health: {
      todayLunch: todayMeals?.almuerzo || 'Sin definir',
      todayDinner: todayMeals?.cena || 'Sin definir',
      pendingShopping,
      lowDoseAlerts,
      pendingAppointments
    },
    facu: {
      subjectsCount: facu.subjects.length,
      approvedCount,
      finalCount,
      average: facuAvg.avg,
      nextExamText
    },
    proyectos: {
      inFocus: focusedProjects.length,
      wipLimit: proyectos.wipLimit,
      totalActive: activeProjects.length,
      openBugs,
      topProjectName: topProject ? `${topProject.code} • ${topProject.name}` : null,
      topNextStep: topProject?.nextStep?.trim() || null
    },
    extras: {
      focusMinutesToday
    }
  };
};

// All Jarvis localStorage keys backed up into a single master JSON file
const ALL_JARVIS_KEYS = [
  'jarvis_daily_records_v1',
  'jarvis_daily_templates_v1',
  'jarvis_micro_habits_v1',
  'jarvis_finanzas_state_v1',
  'jarvis_cerebro_state_v1',
  FARM3D_STORAGE_KEY,
  KNOWLEDGE_STORAGE_KEY,
  HEALTH_STORAGE_KEY,
  FACU_STORAGE_KEY,
  PROJECTS_STORAGE_KEY,
  HUB_EXTRAS_STORAGE_KEY,
  ENABLED_MODULES_STORAGE_KEY,
  'jarvis_focus_live_v1'
];

export const resetAllJarvisData = () => {
  for (const key of ALL_JARVIS_KEYS) {
    localStorage.removeItem(key);
  }
};

export const exportMasterJarvisBackup = () => {
  const payload: Record<string, unknown> = {
    jarvisBackupVersion: '1.0',
    exportedAt: new Date().toISOString(),
    storage: {} as Record<string, unknown>
  };

  const storageObj = payload.storage as Record<string, unknown>;
  for (const key of ALL_JARVIS_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        storageObj[key] = JSON.parse(raw);
      } catch {
        storageObj[key] = raw;
      }
    }
  }

  const dataStr =
    'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
  const a = document.createElement('a');
  a.setAttribute('href', dataStr);
  a.setAttribute('download', `JARVIS_OS_BACKUP_TOTAL_${format(new Date(), 'yyyy-MM-dd')}.json`);
  document.body.appendChild(a);
  a.click();
  a.remove();
};

export const importMasterJarvisBackup = (jsonText: string): boolean => {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !parsed.storage) {
      return false;
    }
    const storageObj = parsed.storage as Record<string, unknown>;
    let restoredCount = 0;
    for (const key of ALL_JARVIS_KEYS) {
      if (storageObj[key] !== undefined) {
        const val =
          typeof storageObj[key] === 'string'
            ? (storageObj[key] as string)
            : JSON.stringify(storageObj[key]);
        localStorage.setItem(key, val);
        restoredCount++;
      }
    }
    return restoredCount > 0;
  } catch {
    return false;
  }
};
