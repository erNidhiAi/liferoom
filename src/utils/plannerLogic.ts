import type {
  BookItem,
  BudgetCategory,
  CalendarEvent,
  CaptureResult,
  EventCategory,
  FontPreset,
  HabitCategory,
  HabitItem,
  JournalEntry,
  MoodId,
  MotionLevel,
  PaperStyle,
  PlannerState,
  PriorityTask,
  QuickNote,
  SavingsJar,
  SceneTime,
  ShelfStatus,
  ThemeId,
  TimeBlock,
  Transaction,
  UnscheduledChip,
  UserPreferences,
  VisionItem,
  WeeklyReset,
} from '../types';
import { addDays, createId, toDateKey } from './helpers';

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const THEMES: ThemeId[] = ['blush', 'mocha', 'sage', 'plum', 'midnight'];
const FONTS: FontPreset[] = ['classic', 'modern', 'soft'];
const SCENES: SceneTime[] = ['sunrise', 'day', 'sunset', 'night'];
const MOTIONS: MotionLevel[] = ['immersive', 'balanced', 'gentle'];
const MOODS: MoodId[] = ['rough', 'low', 'okay', 'good', 'great'];
const HABIT_CATS: HabitCategory[] = ['body', 'mind', 'life'];
const EVENT_CATS: EventCategory[] = ['personal', 'wellness', 'creative', 'finance', 'social'];
const PAPER_STYLES: PaperStyle[] = ['lined', 'dotted', 'blank'];
const SHELF_STATUSES: ShelfStatus[] = ['reading', 'completed', 'wishlist'];
const STAMPS: JournalEntry['stamp'][] = ['lavender', 'rose', 'daisy', 'moon', 'butterfly', 'leaf'];
const MOTIFS: VisionItem['motif'][] = ['sun', 'mountain', 'home', 'forest', 'coffee', 'moon'];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isNonEmptyStr(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function daysBetween(fromKey: string, toKey: string): number {
  if (!DATE_KEY_RE.test(fromKey) || !DATE_KEY_RE.test(toKey)) return 0;
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function computeHabitStreak(completedDates: string[], today: string): number {
  const set = new Set(completedDates.filter((d) => DATE_KEY_RE.test(d)));
  if (set.size === 0) return 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  if (!set.has(cursor)) return 0;
  let count = 0;
  while (set.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export interface RolloverResult {
  state: PlannerState;
  didRollover: boolean;
  freezesUsed: number;
  streakBroken: boolean;
}

/**
 * Resets daily counters when the calendar date advances, recomputes individual
 * habit streaks, and automatically spends saved rest days for missed days.
 */
export function rolloverDay(state: PlannerState, today: string): RolloverResult {
  const lastActive = state.lastActiveDate;
  if (lastActive === today) {
    return { state, didRollover: false, freezesUsed: 0, streakBroken: false };
  }

  // If upgrading from a legacy state without lastActiveDate, initialize cleanly without wiping streak.
  if (!lastActive || !DATE_KEY_RE.test(lastActive)) {
    return {
      state: {
        ...state,
        lastActiveDate: today,
        lastStreakDate:
          state.lastStreakDate ||
          (state.habits.some((h) => h.completedDates.includes(today)) ? today : undefined),
        freezeEarnedAtStreak:
          typeof state.freezeEarnedAtStreak === 'number'
            ? state.freezeEarnedAtStreak
            : Math.floor(state.streakDays / 7) * 7,
      },
      didRollover: false,
      freezesUsed: 0,
      streakBroken: false,
    };
  }

  // Clock moved backwards — leave data intact.
  const gap = daysBetween(lastActive, today);
  if (gap <= 0) {
    return { state, didRollover: false, freezesUsed: 0, streakBroken: false };
  }

  // Reset daily habit progress & recompute streaks from completedDates.
  const nextHabits = state.habits.map((h) => {
    const doneToday = h.completedDates.includes(today);
    let todayValue = 0;
    if (h.id === 'h-water') {
      todayValue = state.waterIntake[today] ?? 0;
    } else if (h.id === 'h-sleep') {
      todayValue = state.sleepLog[today] ?? 0;
    } else if (doneToday) {
      todayValue = h.targetValue;
    }
    return {
      ...h,
      todayValue,
      streak: computeHabitStreak(h.completedDates, today),
    };
  });

  // Determine how many days strictly before today were missed since the last day with streak credit.
  let streakDays = state.streakDays;
  let streakFreezes = state.streakFreezes;
  let freezeEarnedAtStreak = state.freezeEarnedAtStreak ?? Math.floor(streakDays / 7) * 7;
  let freezesUsed = 0;
  let streakBroken = false;

  if (streakDays > 0) {
    const anchor =
      state.lastStreakDate && DATE_KEY_RE.test(state.lastStreakDate)
        ? state.lastStreakDate
        : state.habits.some((h) => h.completedDates.includes(lastActive))
          ? lastActive
          : addDays(lastActive, -1);

    // Collect every completed date across habits so retroactive completions count too.
    const anyCompletedDates = new Set<string>();
    for (const h of state.habits) {
      for (const d of h.completedDates) anyCompletedDates.add(d);
    }

    const totalDaysSinceAnchor = daysBetween(anchor, today);
    let missedDays = 0;
    for (let i = 1; i < totalDaysSinceAnchor; i++) {
      const checkKey = addDays(anchor, i);
      if (!anyCompletedDates.has(checkKey)) {
        missedDays += 1;
      }
    }

    if (missedDays > 0) {
      if (streakFreezes >= missedDays) {
        streakFreezes -= missedDays;
        freezesUsed = missedDays;
      } else {
        streakDays = 0;
        freezeEarnedAtStreak = 0;
        streakBroken = true;
      }
    }
  }

  return {
    state: {
      ...state,
      lastActiveDate: today,
      xpToday: 0,
      streakDays,
      streakFreezes,
      freezeEarnedAtStreak,
      habits: nextHabits,
    },
    didRollover: true,
    freezesUsed,
    streakBroken,
  };
}

/**
 * Increments the overall streak at most once per day when any habit completes,
 * and awards 1 saved rest day for every 7 consecutive days.
 */
export function recordDailyStreakProgress(
  state: PlannerState,
  today: string
): { state: PlannerState; earnedFreeze: boolean } {
  const anyDoneToday = state.habits.some((h) => h.completedDates.includes(today));
  if (!anyDoneToday || state.lastStreakDate === today) {
    return { state, earnedFreeze: false };
  }

  const nextStreak = state.streakDays + 1;
  const lastMilestone = state.freezeEarnedAtStreak ?? Math.floor(state.streakDays / 7) * 7;
  const earnedFreeze = nextStreak > 0 && nextStreak % 7 === 0 && nextStreak > lastMilestone;

  return {
    state: {
      ...state,
      lastStreakDate: today,
      streakDays: nextStreak,
      streakFreezes: earnedFreeze ? state.streakFreezes + 1 : state.streakFreezes,
      freezeEarnedAtStreak: earnedFreeze ? nextStreak : lastMilestone,
    },
    earnedFreeze,
  };
}

export type ParsedCapture =
  | { kind: 'money'; amount: number; symbol: string; title: string; category: string }
  | { kind: 'water'; glasses: number }
  | { kind: 'read'; pages: number }
  | { kind: 'calendar'; title: string; date: string; time: string; displayTime: string; dayLabel: string; category: EventCategory }
  | { kind: 'habit'; keyword: string }
  | { kind: 'todo'; title: string };

/**
 * Pure natural-language Quick Capture parser.
 * Avoids false positives like "revise chapters 5" (trailing "rs") and "water the plants",
 * and properly parses comma-grouped numbers like "rent ₹1,200".
 */
export function parseQuickCapture(
  input: string,
  today: string,
  defaultCurrency = '₹'
): ParsedCapture | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. Money pattern: requires explicit currency symbol (including A$/C$) or word-bounded Rs./INR,
  //    and supports comma-grouped numbers (e.g. ₹1,200, ₹1,25,000, A$6, C$12, $42.50, Rs. 250).
  const moneyMatch = trimmed.match(
    /(?:^|\s)((?:(A\$|C\$|[₹$€£¥])|\b(?:rs\.?|inr))\s*(\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d{1,2}))?)(?=\s|$|[.,;!?])/i
  );
  if (moneyMatch) {
    const rawToken = moneyMatch[1];
    const matchedSym = (moneyMatch[2] || (/rs\.?|inr/i.test(rawToken) ? '₹' : defaultCurrency)).toUpperCase();
    const numStr = moneyMatch[3].replace(/,/g, '') + (moneyMatch[4] ? `.${moneyMatch[4]}` : '');
    const amount = parseFloat(numStr);
    if (Number.isFinite(amount) && amount > 0) {
      const label = trimmed.replace(rawToken, ' ').replace(/\s+/g, ' ').trim() || 'Quick expense';
      const title = label.charAt(0).toUpperCase() + label.slice(1);
      const category = /coffee|latte|matcha|chai|tea|bun/i.test(label)
        ? 'Coffee & Treats'
        : /grocer|market|milk|fruit|sabzi|veg/i.test(label)
          ? 'Groceries'
          : /dinner|lunch|ramen|takeaway|food|swiggy|zomato/i.test(label)
            ? 'Dining'
            : /metro|train|cab|auto|uber|bus/i.test(label)
              ? 'Transit'
              : 'Home';
      return { kind: 'money', amount, symbol: matchedSym, title, category };
    }
  }

  // 2. Hydration pattern: strictly drinking water (never "water the plants", "water flowers", etc.)
  const isPlantWatering = /\b(plant|plants|flower|flowers|garden|lawn|monstera|pothos|tree|herb|herbs|soil|pot|pots)\b/i.test(trimmed);
  if (!isPlantWatering) {
    const drinkMatch =
      trimmed.match(/^(?:drank|drink|had)\s+(?:(\d+)\s+)?(?:glass(?:es)?|cup(?:s)?)\s+of\s+water\b/i) ||
      trimmed.match(/^(?:drank|drink|had)\s+(?:(\d+)\s+)?water\b/i) ||
      trimmed.match(/^(\d+)\s+(?:glass(?:es)?|cup(?:s)?)\s+(?:of\s+)?water\b/i) ||
      trimmed.match(/^water\s+(\d+)\s*(?:glass(?:es)?|cup(?:s)?)?$/i);
    if (drinkMatch) {
      const count = drinkMatch[1] ? Math.max(1, Math.min(20, parseInt(drinkMatch[1], 10))) : 1;
      return { kind: 'water', glasses: count };
    }
  }

  // 3. Reading pages pattern
  const readMatch = trimmed.match(/\bread\s+(\d+)\s*pages?\b/i);
  if (readMatch) {
    const pages = Math.max(1, parseInt(readMatch[1], 10));
    return { kind: 'read', pages };
  }

  // 4. Calendar pattern: mentions explicit time or weekday
  const timeMatch = trimmed.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  const dayMatch = trimmed.match(
    /\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i
  );
  if (timeMatch || dayMatch) {
    let hour = 10;
    let minute = '00';
    if (timeMatch) {
      hour = parseInt(timeMatch[1], 10);
      minute = timeMatch[2] || '00';
      const mer = timeMatch[3].toLowerCase();
      if (mer === 'pm' && hour < 12) hour += 12;
      if (mer === 'am' && hour === 12) hour = 0;
    }
    const formattedTime = `${String(hour).padStart(2, '0')}:${minute}`;
    let targetDate = today;
    if (dayMatch) {
      const word = dayMatch[1].toLowerCase();
      if (word === 'tomorrow') {
        targetDate = addDays(today, 1);
      } else if (word !== 'today') {
        const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const targetIdx = weekdays.indexOf(word);
        const dt = parseDateKey(today);
        let diff = targetIdx - dt.getDay();
        if (diff <= 0) diff += 7;
        targetDate = addDays(today, diff);
      }
    }
    const cleaned = trimmed
      .replace(timeMatch?.[0] || '', '')
      .replace(dayMatch?.[0] || '', '')
      .replace(/\s+/g, ' ')
      .trim();
    const title = cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : trimmed;
    const category: EventCategory = /dentist|doctor|gym|walk|yoga/i.test(trimmed)
      ? 'wellness'
      : 'personal';
    return {
      kind: 'calendar',
      title,
      date: targetDate,
      time: formattedTime,
      displayTime: timeMatch ? timeMatch[0] : formattedTime,
      dayLabel: dayMatch ? dayMatch[1] : 'Today',
      category,
    };
  }

  // 5. Single-word habit shortcut
  if (/^(gym|run|walk|yoga|stretch|meditate|journal)$/i.test(trimmed)) {
    return { kind: 'habit', keyword: trimmed };
  }

  // 6. Default: gentle To-do item
  return {
    kind: 'todo',
    title: trimmed.charAt(0).toUpperCase() + trimmed.slice(1),
  };
}

export function filterTransactionsForMonth(
  transactions: Transaction[],
  dateOrMonthKey: string
): Transaction[] {
  const monthKey = dateOrMonthKey.slice(0, 7); // YYYY-MM
  return transactions.filter((t) => typeof t.date === 'string' && t.date.startsWith(monthKey));
}

function validatePreferences(raw: unknown, fallback: UserPreferences): UserPreferences | null {
  if (!isRecord(raw)) return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : fallback.name;
  const theme = THEMES.includes(raw.theme as ThemeId) ? (raw.theme as ThemeId) : fallback.theme;
  const fontPreset = FONTS.includes(raw.fontPreset as FontPreset)
    ? (raw.fontPreset as FontPreset)
    : fallback.fontPreset;
  const scene = SCENES.includes(raw.scene as SceneTime) ? (raw.scene as SceneTime) : fallback.scene;
  const motionLevel = MOTIONS.includes(raw.motionLevel as MotionLevel)
    ? (raw.motionLevel as MotionLevel)
    : fallback.motionLevel;
  const waterGoal = isFiniteNum(raw.waterGoal) && raw.waterGoal > 0 ? Math.min(30, raw.waterGoal) : fallback.waterGoal;
  const yearlyReadingGoal =
    isFiniteNum(raw.yearlyReadingGoal) && raw.yearlyReadingGoal > 0
      ? Math.min(1000, raw.yearlyReadingGoal)
      : fallback.yearlyReadingGoal;
  const monthlyBudget =
    isFiniteNum(raw.monthlyBudget) && raw.monthlyBudget > 0 ? raw.monthlyBudget : fallback.monthlyBudget;
  const currency =
    isNonEmptyStr(raw.currency) && raw.currency.length <= 4 ? raw.currency : fallback.currency;
  const showPetals = typeof raw.showPetals === 'boolean' ? raw.showPetals : fallback.showPetals;

  return {
    name: name || fallback.name,
    theme,
    fontPreset,
    scene,
    motionLevel,
    waterGoal,
    yearlyReadingGoal,
    monthlyBudget,
    currency,
    showPetals,
  };
}

function validateStringNumberMap(raw: unknown): Record<string, number> {
  if (!isRecord(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (DATE_KEY_RE.test(k) && isFiniteNum(v) && v >= 0) {
      out[k] = v;
    }
  }
  return out;
}

function validateMoodLog(raw: unknown): Record<string, MoodId> {
  if (!isRecord(raw)) return {};
  const out: Record<string, MoodId> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (DATE_KEY_RE.test(k) && MOODS.includes(v as MoodId)) {
      out[k] = v as MoodId;
    }
  }
  return out;
}

function validateThreeGoodThings(raw: unknown): Record<string, string[]> {
  if (!isRecord(raw)) return {};
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (DATE_KEY_RE.test(k) && Array.isArray(v)) {
      out[k] = v.filter((s): s is string => typeof s === 'string').slice(0, 3);
    }
  }
  return out;
}

export type ValidationResult =
  | { ok: true; state: PlannerState }
  | { ok: false; error: string };

/**
 * Strictly validates and normalizes imported JSON or remote Firestore snapshots
 * so partial/corrupted files can never crash the React app.
 */
export function validateAndNormalizeState(
  raw: unknown,
  fallback: PlannerState,
  today = toDateKey()
): ValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }
  const preferences = validatePreferences(raw.preferences, fallback.preferences);
  if (!preferences) {
    return { ok: false, error: 'Backup file is missing valid preferences.' };
  }

  // Require at least one recognizable data collection array to reject unrelated JSON files.
  const coreKeys = ['priorities', 'events', 'habits', 'journalEntries', 'books', 'transactions', 'visionItems', 'notes'];
  const hasCoreCollection = coreKeys.some((k) => Array.isArray(raw[k]));
  if (!hasCoreCollection) {
    return { ok: false, error: 'Backup file does not look like a Liferoom export.' };
  }

  const priorities: PriorityTask[] = Array.isArray(raw.priorities)
    ? raw.priorities
        .filter((p): p is Record<string, unknown> => isRecord(p) && isNonEmptyStr(p.title))
        .map((p) => ({
          id: isNonEmptyStr(p.id) ? p.id : createId('p'),
          title: (p.title as string).trim(),
          completed: Boolean(p.completed),
          category: HABIT_CATS.includes(p.category as HabitCategory) ? (p.category as HabitCategory) : 'life',
          dueTime: typeof p.dueTime === 'string' ? p.dueTime : undefined,
        }))
    : [];

  const events: CalendarEvent[] = Array.isArray(raw.events)
    ? raw.events
        .filter((e): e is Record<string, unknown> => isRecord(e) && isNonEmptyStr(e.title) && typeof e.date === 'string' && DATE_KEY_RE.test(e.date))
        .map((e) => ({
          id: isNonEmptyStr(e.id) ? e.id : createId('ev'),
          title: (e.title as string).trim(),
          date: e.date as string,
          time: typeof e.time === 'string' ? e.time : '10:00',
          category: EVENT_CATS.includes(e.category as EventCategory) ? (e.category as EventCategory) : 'personal',
          note: typeof e.note === 'string' ? e.note : undefined,
        }))
    : [];

  const unscheduledChips: UnscheduledChip[] = Array.isArray(raw.unscheduledChips)
    ? raw.unscheduledChips
        .filter((c): c is Record<string, unknown> => isRecord(c) && isNonEmptyStr(c.title) && isFiniteNum(c.hours))
        .map((c) => ({
          id: isNonEmptyStr(c.id) ? c.id : createId('chip'),
          title: (c.title as string).trim(),
          hours: Math.max(0.5, Math.min(12, c.hours as number)),
          color: isNonEmptyStr(c.color) ? c.color : '#7ca3c7',
        }))
    : fallback.unscheduledChips;

  const timeBlocks: TimeBlock[] = Array.isArray(raw.timeBlocks)
    ? raw.timeBlocks
        .filter(
          (tb): tb is Record<string, unknown> =>
            isRecord(tb) &&
            isNonEmptyStr(tb.title) &&
            isFiniteNum(tb.dayIndex) &&
            isFiniteNum(tb.startHour) &&
            isFiniteNum(tb.duration)
        )
        .map((tb) => ({
          id: isNonEmptyStr(tb.id) ? tb.id : createId('tb'),
          chipId: typeof tb.chipId === 'string' ? tb.chipId : undefined,
          dayIndex: Math.max(0, Math.min(6, Math.round(tb.dayIndex as number))),
          startHour: Math.max(8, Math.min(20, tb.startHour as number)),
          duration: Math.max(0.5, Math.min(12, tb.duration as number)),
          title: (tb.title as string).trim(),
          color: isNonEmptyStr(tb.color) ? tb.color : '#8f9fb2',
          fixed: Boolean(tb.fixed),
        }))
    : [];

  const habits: HabitItem[] = Array.isArray(raw.habits)
    ? raw.habits
        .filter((h): h is Record<string, unknown> => isRecord(h) && isNonEmptyStr(h.name))
        .map((h) => {
          const completedDates = Array.isArray(h.completedDates)
            ? h.completedDates.filter((d): d is string => typeof d === 'string' && DATE_KEY_RE.test(d))
            : [];
          return {
            id: isNonEmptyStr(h.id) ? h.id : createId('h'),
            name: (h.name as string).trim(),
            category: HABIT_CATS.includes(h.category as HabitCategory) ? (h.category as HabitCategory) : 'life',
            unit: isNonEmptyStr(h.unit) ? h.unit : 'done',
            targetValue: isFiniteNum(h.targetValue) && h.targetValue > 0 ? h.targetValue : 1,
            todayValue: isFiniteNum(h.todayValue) && h.todayValue >= 0 ? h.todayValue : 0,
            streak: isFiniteNum(h.streak) && h.streak >= 0 ? h.streak : computeHabitStreak(completedDates, today),
            completedDates,
            accent: isNonEmptyStr(h.accent) ? h.accent : '#7aa97f',
          };
        })
    : [];

  const journalEntries: JournalEntry[] = Array.isArray(raw.journalEntries)
    ? raw.journalEntries
        .filter((j): j is Record<string, unknown> => isRecord(j) && typeof j.date === 'string' && DATE_KEY_RE.test(j.date))
        .map((j) => ({
          id: isNonEmptyStr(j.id) ? j.id : createId('j'),
          date: j.date as string,
          title: typeof j.title === 'string' ? j.title : 'Untitled page',
          content: typeof j.content === 'string' ? j.content : '',
          mood: MOODS.includes(j.mood as MoodId) ? (j.mood as MoodId) : 'okay',
          paperStyle: PAPER_STYLES.includes(j.paperStyle as PaperStyle) ? (j.paperStyle as PaperStyle) : 'lined',
          favorite: Boolean(j.favorite),
          tags: Array.isArray(j.tags) ? j.tags.filter((t): t is string => typeof t === 'string') : [],
          stamp: STAMPS.includes(j.stamp as JournalEntry['stamp']) ? (j.stamp as JournalEntry['stamp']) : 'lavender',
        }))
    : [];

  const books: BookItem[] = Array.isArray(raw.books)
    ? raw.books
        .filter((b): b is Record<string, unknown> => isRecord(b) && isNonEmptyStr(b.title))
        .map((b) => {
          const totalPages = isFiniteNum(b.totalPages) && b.totalPages > 0 ? Math.round(b.totalPages) : 200;
          const currentPage = isFiniteNum(b.currentPage) ? Math.max(0, Math.min(totalPages, Math.round(b.currentPage))) : 0;
          return {
            id: isNonEmptyStr(b.id) ? b.id : createId('b'),
            title: (b.title as string).trim(),
            author: isNonEmptyStr(b.author) ? b.author : 'Unknown author',
            status: SHELF_STATUSES.includes(b.status as ShelfStatus) ? (b.status as ShelfStatus) : 'reading',
            currentPage,
            totalPages,
            rating: isFiniteNum(b.rating) ? Math.max(0, Math.min(5, b.rating)) : 0,
            spineColor: isNonEmptyStr(b.spineColor) ? b.spineColor : '#8fa399',
            coverAccent: isNonEmptyStr(b.coverAccent) ? b.coverAccent : '#f6dde5',
            genre: typeof b.genre === 'string' ? b.genre : 'Fiction',
            notes: typeof b.notes === 'string' ? b.notes : '',
            favoriteQuote: typeof b.favoriteQuote === 'string' ? b.favoriteQuote : undefined,
            height: isFiniteNum(b.height) ? b.height : undefined,
            width: isFiniteNum(b.width) ? b.width : undefined,
          };
        })
    : [];

  const transactions: Transaction[] = Array.isArray(raw.transactions)
    ? raw.transactions
        .filter(
          (t): t is Record<string, unknown> =>
            isRecord(t) &&
            isNonEmptyStr(t.title) &&
            isFiniteNum(t.amount) &&
            t.amount >= 0 &&
            typeof t.date === 'string' &&
            DATE_KEY_RE.test(t.date)
        )
        .map((t) => ({
          id: isNonEmptyStr(t.id) ? t.id : createId('t'),
          title: (t.title as string).trim(),
          amount: t.amount as number,
          type: t.type === 'income' ? 'income' : 'expense',
          category: isNonEmptyStr(t.category) ? t.category : 'Home',
          date: t.date as string,
          time: typeof t.time === 'string' ? t.time : undefined,
        }))
    : [];

  const savingsJars: SavingsJar[] = Array.isArray(raw.savingsJars)
    ? raw.savingsJars
        .filter((j): j is Record<string, unknown> => isRecord(j) && isNonEmptyStr(j.name) && isFiniteNum(j.goal))
        .map((j) => ({
          id: isNonEmptyStr(j.id) ? j.id : createId('sj'),
          name: (j.name as string).trim(),
          current: isFiniteNum(j.current) && j.current >= 0 ? j.current : 0,
          goal: Math.max(1, j.goal as number),
          color: isNonEmptyStr(j.color) ? j.color : '#7aa97f',
          note: typeof j.note === 'string' ? j.note : '',
        }))
    : [];

  const budgetCategories: BudgetCategory[] = Array.isArray(raw.budgetCategories)
    ? raw.budgetCategories
        .filter((bc): bc is Record<string, unknown> => isRecord(bc) && isNonEmptyStr(bc.category) && isFiniteNum(bc.limit))
        .map((bc) => ({
          category: (bc.category as string).trim(),
          limit: Math.max(1, bc.limit as number),
          color: isNonEmptyStr(bc.color) ? bc.color : '#7aa97f',
        }))
    : fallback.budgetCategories;

  const visionItems: VisionItem[] = Array.isArray(raw.visionItems)
    ? raw.visionItems
        .filter((v): v is Record<string, unknown> => isRecord(v) && isNonEmptyStr(v.title))
        .map((v) => ({
          id: isNonEmptyStr(v.id) ? v.id : createId('v'),
          title: (v.title as string).trim(),
          nextStep: typeof v.nextStep === 'string' ? v.nextStep : '',
          progress: isFiniteNum(v.progress) ? Math.max(0, Math.min(100, v.progress)) : 0,
          palette:
            Array.isArray(v.palette) &&
            v.palette.length === 3 &&
            v.palette.every((c) => typeof c === 'string')
              ? (v.palette as [string, string, string])
              : ['#f6dde5', '#dfeaf5', '#ad4a67'],
          tilt: isFiniteNum(v.tilt) ? v.tilt : 0,
          motif: MOTIFS.includes(v.motif as VisionItem['motif']) ? (v.motif as VisionItem['motif']) : 'sun',
          category: typeof v.category === 'string' ? v.category : 'Dream',
          photoUrl: typeof v.photoUrl === 'string' && v.photoUrl.startsWith('data:image/') ? v.photoUrl : undefined,
        }))
    : [];

  const notes: QuickNote[] = Array.isArray(raw.notes)
    ? raw.notes
        .filter((n): n is Record<string, unknown> => isRecord(n))
        .map((n) => ({
          id: isNonEmptyStr(n.id) ? n.id : createId('n'),
          title: typeof n.title === 'string' ? n.title : 'Untitled note',
          body: typeof n.body === 'string' ? n.body : '',
          updatedAt: typeof n.updatedAt === 'string' && DATE_KEY_RE.test(n.updatedAt) ? n.updatedAt : today,
          pinned: Boolean(n.pinned),
        }))
    : [];

  const weeklyResetRaw = isRecord(raw.weeklyReset) ? raw.weeklyReset : {};
  const weeklyReset: WeeklyReset = {
    wentWell: typeof weeklyResetRaw.wentWell === 'string' ? weeklyResetRaw.wentWell : '',
    canWait: typeof weeklyResetRaw.canWait === 'string' ? weeklyResetRaw.canWait : '',
    whatsNext: typeof weeklyResetRaw.whatsNext === 'string' ? weeklyResetRaw.whatsNext : '',
    closedDate:
      typeof weeklyResetRaw.closedDate === 'string' && DATE_KEY_RE.test(weeklyResetRaw.closedDate)
        ? weeklyResetRaw.closedDate
        : undefined,
  };

  const recentCaptures: CaptureResult[] = Array.isArray(raw.recentCaptures)
    ? raw.recentCaptures
        .filter(
          (c): c is Record<string, unknown> =>
            isRecord(c) &&
            ['calendar', 'todo', 'money', 'habits'].includes(String(c.tray)) &&
            typeof c.label === 'string'
        )
        .map((c) => ({
          tray: c.tray as CaptureResult['tray'],
          label: c.label as string,
          raw: typeof c.raw === 'string' ? c.raw : (c.label as string),
          createdAt: isFiniteNum(c.createdAt) ? c.createdAt : Date.now(),
        }))
        .slice(0, 12)
    : [];

  const streakDays = isFiniteNum(raw.streakDays) && raw.streakDays >= 0 ? Math.floor(raw.streakDays) : 0;

  return {
    ok: true,
    state: {
      preferences,
      lastActiveDate:
        typeof raw.lastActiveDate === 'string' && DATE_KEY_RE.test(raw.lastActiveDate)
          ? raw.lastActiveDate
          : today,
      lastStreakDate:
        typeof raw.lastStreakDate === 'string' && DATE_KEY_RE.test(raw.lastStreakDate)
          ? raw.lastStreakDate
          : undefined,
      freezeEarnedAtStreak:
        isFiniteNum(raw.freezeEarnedAtStreak) && raw.freezeEarnedAtStreak >= 0
          ? Math.floor(raw.freezeEarnedAtStreak)
          : Math.floor(streakDays / 7) * 7,
      streakDays,
      streakFreezes: isFiniteNum(raw.streakFreezes) && raw.streakFreezes >= 0 ? Math.floor(raw.streakFreezes) : 0,
      xpToday: isFiniteNum(raw.xpToday) && raw.xpToday >= 0 ? Math.floor(raw.xpToday) : 0,
      totalXp: isFiniteNum(raw.totalXp) && raw.totalXp >= 0 ? Math.floor(raw.totalXp) : 0,
      priorities,
      events,
      unscheduledChips,
      timeBlocks,
      habits,
      journalEntries,
      threeGoodThings: validateThreeGoodThings(raw.threeGoodThings),
      moodLog: validateMoodLog(raw.moodLog),
      sleepLog: validateStringNumberMap(raw.sleepLog),
      waterIntake: validateStringNumberMap(raw.waterIntake),
      meditationMinutes: isFiniteNum(raw.meditationMinutes) && raw.meditationMinutes >= 0 ? Math.floor(raw.meditationMinutes) : 0,
      books,
      transactions,
      savingsJars,
      budgetCategories,
      visionItems,
      notes,
      weeklyReset,
      recentCaptures,
    },
  };
}

export interface StateSummary {
  habits: number;
  tasks: number;
  journalPages: number;
  books: number;
  transactions: number;
  streakDays: number;
}

export function summarizeState(state: PlannerState): StateSummary {
  return {
    habits: state.habits.length,
    tasks: state.priorities.length,
    journalPages: state.journalEntries.length,
    books: state.books.length,
    transactions: state.transactions.length,
    streakDays: state.streakDays,
  };
}
