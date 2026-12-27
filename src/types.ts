export type PageId =
  | 'dashboard'
  | 'calendar'
  | 'habits'
  | 'journal'
  | 'bookshelf'
  | 'finance'
  | 'vision'
  | 'settings';

export type ThemeId = 'blush' | 'mocha' | 'sage' | 'plum' | 'midnight';

export type FontPreset = 'classic' | 'modern' | 'soft';

export type SceneTime = 'sunrise' | 'day' | 'sunset' | 'night';

export type MotionLevel = 'immersive' | 'balanced' | 'gentle';

export type MoodId = 'rough' | 'low' | 'okay' | 'good' | 'great';

export type EventCategory = 'personal' | 'wellness' | 'creative' | 'finance' | 'social';

export type HabitCategory = 'body' | 'mind' | 'life';

export type PaperStyle = 'lined' | 'dotted' | 'blank';

export type ShelfStatus = 'reading' | 'completed' | 'wishlist';

export interface PriorityTask {
  id: string;
  title: string;
  completed: boolean;
  category: HabitCategory;
  dueTime?: string;
}

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  time: string;
  category: EventCategory;
  note?: string;
}

export interface UnscheduledChip {
  id: string;
  title: string;
  hours: number;
  color: string;
}

export interface TimeBlock {
  id: string;
  chipId?: string;
  dayIndex: number; // 0 = Mon .. 6 = Sun
  startHour: number; // 8..20
  duration: number; // hours
  title: string;
  color: string;
  fixed?: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  category: HabitCategory;
  unit: string;
  targetValue: number;
  todayValue: number;
  streak: number;
  completedDates: string[]; // YYYY-MM-DD
  accent: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string;
  mood: MoodId;
  paperStyle: PaperStyle;
  favorite: boolean;
  tags: string[];
  stamp: 'lavender' | 'rose' | 'daisy' | 'moon' | 'butterfly' | 'leaf';
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  status: ShelfStatus;
  currentPage: number;
  totalPages: number;
  rating: number;
  spineColor: string;
  coverAccent: string;
  genre: string;
  notes: string;
  favoriteQuote?: string;
  height?: number; // px for realistic shelf variety
  width?: number;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
  time?: string;
}

export interface SavingsJar {
  id: string;
  name: string;
  current: number;
  goal: number;
  color: string;
  note: string;
}

export interface BudgetCategory {
  category: string;
  limit: number;
  color: string;
}

export interface VisionItem {
  id: string;
  title: string;
  nextStep: string;
  progress: number; // 0..100
  palette: [string, string, string];
  tilt: number; // degrees
  motif: 'sun' | 'mountain' | 'home' | 'forest' | 'coffee' | 'moon';
  category: string;
  photoUrl?: string;
}

export interface QuickNote {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
  pinned?: boolean;
}

export interface WeeklyReset {
  wentWell: string;
  canWait: string;
  whatsNext: string;
  closedDate?: string;
}

export interface CaptureResult {
  tray: 'calendar' | 'todo' | 'money' | 'habits';
  label: string;
  raw: string;
  createdAt: number;
}

export interface UserPreferences {
  name: string;
  theme: ThemeId;
  fontPreset: FontPreset;
  scene: SceneTime;
  motionLevel: MotionLevel;
  waterGoal: number;
  yearlyReadingGoal: number;
  monthlyBudget: number;
  currency: string;
  showPetals: boolean;
}

export interface PlannerState {
  preferences: UserPreferences;
  lastActiveDate?: string; // YYYY-MM-DD of last daily rollover
  lastStreakDate?: string; // YYYY-MM-DD of last day streak incremented
  freezeEarnedAtStreak?: number; // streakDays milestone when last rest day was earned
  streakDays: number;
  streakFreezes: number;
  xpToday: number;
  totalXp: number;
  priorities: PriorityTask[];
  events: CalendarEvent[];
  unscheduledChips: UnscheduledChip[];
  timeBlocks: TimeBlock[];
  habits: HabitItem[];
  journalEntries: JournalEntry[];
  threeGoodThings: Record<string, string[]>;
  moodLog: Record<string, MoodId>;
  sleepLog: Record<string, number>;
  waterIntake: Record<string, number>;
  meditationMinutes: number;
  books: BookItem[];
  transactions: Transaction[];
  savingsJars: SavingsJar[];
  budgetCategories: BudgetCategory[];
  visionItems: VisionItem[];
  notes: QuickNote[];
  weeklyReset: WeeklyReset;
  recentCaptures: CaptureResult[];
}

export interface ToastMessage {
  id: string;
  text: string;
}
