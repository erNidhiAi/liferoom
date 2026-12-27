import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import confetti from 'canvas-confetti';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
} from '../firebase';
import type {
  BookItem,
  CalendarEvent,
  CaptureResult,
  HabitItem,
  JournalEntry,
  MoodId,
  PageId,
  PlannerState,
  PriorityTask,
  QuickNote,
  ToastMessage,
  Transaction,
  UserPreferences,
  VisionItem,
  WeeklyReset,
} from '../types';
import { buildSeedState } from '../data/seedData';
import { createId, toDateKey } from '../utils/helpers';
import {
  computeHabitStreak,
  parseQuickCapture,
  recordDailyStreakProgress,
  rolloverDay,
  summarizeState,
  validateAndNormalizeState,
  type StateSummary,
} from '../utils/plannerLogic';

const STORAGE_KEY = 'liferoom_planner_state_v3';

export interface SyncConflict {
  remoteState: PlannerState;
  remoteJson: string;
  localSummary: StateSummary;
  remoteSummary: StateSummary;
}

interface PlannerContextValue {
  state: PlannerState;
  today: string;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  quickCaptureOpen: boolean;
  setQuickCaptureOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  notify: (text: string) => void;
  celebrate: (intensity?: 'tiny' | 'big') => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  // Quick Capture
  runQuickCapture: (input: string) => CaptureResult | null;
  // Priorities
  addPriority: (title: string, category?: PriorityTask['category'], dueTime?: string) => void;
  togglePriority: (id: string) => void;
  deletePriority: (id: string) => void;
  // Water / Sleep / Mood / Meditation
  pourWater: (delta?: number) => void;
  setSleepHours: (hours: number, date?: string) => void;
  setMood: (mood: MoodId, date?: string) => void;
  logMeditation: (minutes: number) => void;
  // Habits
  toggleHabitToday: (id: string) => void;
  incrementHabit: (id: string, delta: number) => void;
  addHabit: (habit: Omit<HabitItem, 'id' | 'completedDates' | 'todayValue' | 'streak'>) => void;
  deleteHabit: (id: string) => void;
  useStreakFreeze: () => void;
  // Calendar & Time Blocking
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  deleteEvent: (id: string) => void;
  placeChipInWeek: (chipId: string) => void;
  removeTimeBlock: (blockId: string) => void;
  saveWeeklyReset: (reset: WeeklyReset) => void;
  // Journal
  addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => void;
  updateJournalEntry: (id: string, patch: Partial<JournalEntry>) => void;
  deleteJournalEntry: (id: string) => void;
  updateThreeGoodThings: (items: string[], date?: string) => void;
  // Bookshelf
  addBook: (book: Omit<BookItem, 'id'>) => void;
  updateBook: (id: string, patch: Partial<BookItem>) => void;
  deleteBook: (id: string) => void;
  // Finance
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  contributeJar: (id: string, amount: number) => void;
  // Vision & Notes
  addVisionItem: (item: Omit<VisionItem, 'id'>) => void;
  updateVisionItem: (id: string, patch: Partial<VisionItem>) => void;
  deleteVisionItem: (id: string) => void;
  addNote: (title: string, body: string) => void;
  updateNote: (id: string, patch: Partial<QuickNote>) => void;
  deleteNote: (id: string) => void;
  // Auth & Cloud Sync
  firebaseEnabled: boolean;
  user: User | null;
  authLoading: boolean;
  syncStatus: 'local' | 'syncing' | 'synced' | 'error';
  authError: string | null;
  pendingSyncConflict: SyncConflict | null;
  resolveSyncConflict: (choice: 'cloud' | 'local') => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  // Data
  exportJson: () => string;
  importJson: (raw: string) => { ok: boolean; error?: string };
  startBlank: () => void;
  resetAllData: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function loadState(today: string): { state: PlannerState; hasSavedLocal: boolean; rolloverNote: string | null } {
  const seed = buildSeedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: seed, hasSavedLocal: false, rolloverNote: null };
    const parsed = JSON.parse(raw);
    const validated = validateAndNormalizeState(parsed, seed, today);
    if (!validated.ok) return { state: seed, hasSavedLocal: false, rolloverNote: null };
    const rolled = rolloverDay(validated.state, today);
    let rolloverNote: string | null = null;
    if (rolled.freezesUsed > 0) {
      rolloverNote = `Used ${rolled.freezesUsed} saved rest ${rolled.freezesUsed === 1 ? 'day' : 'days'} to protect your streak.`;
    } else if (rolled.streakBroken) {
      rolloverNote = 'A fresh day to start a new gentle streak.';
    }
    return { state: rolled.state, hasSavedLocal: true, rolloverNote };
  } catch {
    return { state: seed, hasSavedLocal: false, rolloverNote: null };
  }
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(() => toDateKey());
  const initialRef = useRef<ReturnType<typeof loadState> | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadState(today);
  }

  const [state, setState] = useState<PlannerState>(() => initialRef.current!.state);
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingSyncConflict, setPendingSyncConflict] = useState<SyncConflict | null>(null);

  const hasSavedLocalRef = useRef(initialRef.current.hasSavedLocal);
  const initialRolloverNoteRef = useRef(initialRef.current.rolloverNote);
  const lastRemoteJsonRef = useRef<string | null>(null);
  const remoteReadyRef = useRef(false);
  const isInitialRemoteSnapRef = useRef(true);
  const stateRef = useRef(state);
  stateRef.current = state;

  const notify = useCallback((text: string) => {
    const id = createId('toast');
    setToasts((prev) => {
      if (prev.some((t) => t.text === text)) return prev;
      return [...prev.slice(-2), { id, text }];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Show any automatic rest-day toast from initial rollover once after mount
  useEffect(() => {
    if (initialRolloverNoteRef.current) {
      notify(initialRolloverNoteRef.current);
      initialRolloverNoteRef.current = null;
    }
  }, [notify]);

  // Roll over cleanly if the calendar date changes while the tab stays open
  useEffect(() => {
    const checkDate = () => {
      const nowKey = toDateKey();
      if (nowKey !== today) {
        setToday(nowKey);
        setState((prev) => {
          const res = rolloverDay(prev, nowKey);
          if (res.freezesUsed > 0) {
            window.setTimeout(() => notify(`Used ${res.freezesUsed} saved rest ${res.freezesUsed === 1 ? 'day' : 'days'} to protect your streak.`), 0);
          } else if (res.streakBroken) {
            window.setTimeout(() => notify('A fresh day to start a new gentle streak.'), 0);
          }
          return res.state;
        });
      }
    };
    const interval = window.setInterval(checkDate, 60_000);
    window.addEventListener('visibilitychange', checkDate);
    window.addEventListener('focus', checkDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('visibilitychange', checkDate);
      window.removeEventListener('focus', checkDate);
    };
  }, [today, notify]);

  // Persist to localStorage immediately for fast offline-first feel
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      hasSavedLocalRef.current = true;
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const applyHabitStreakUpdate = useCallback((prev: PlannerState, currentToday: string) => {
    const res = recordDailyStreakProgress(prev, currentToday);
    if (res.earnedFreeze) {
      window.setTimeout(() => {
        notify('7 days in a row — you earned a saved rest day!');
      }, 0);
    }
    return res.state;
  }, [notify]);

  // Firebase Auth & scoped Firestore listener (skipped cleanly when Firebase env vars are absent)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setAuthLoading(false);
      setSyncStatus('local');
      return;
    }

    const fbAuth = auth;
    const fbDb = db;
    let unsubPlanner: Unsubscribe | null = null;

    const unsubAuth = onAuthStateChanged(fbAuth, async (nextUser) => {
      unsubPlanner?.();
      unsubPlanner = null;
      remoteReadyRef.current = false;
      isInitialRemoteSnapRef.current = true;
      setPendingSyncConflict(null);
      setUser(nextUser);
      setAuthLoading(false);

      if (!nextUser) {
        setSyncStatus('local');
        lastRemoteJsonRef.current = null;
        return;
      }

      setSyncStatus('syncing');
      setAuthError(null);

      // Upsert minimal owner-only profile document
      const userPath = `users/${nextUser.uid}`;
      try {
        await setDoc(
          doc(fbDb, 'users', nextUser.uid),
          {
            uid: nextUser.uid,
            displayName: (nextUser.displayName || stateRef.current.preferences.name || 'Friend').slice(0, 100),
            photoURL: (nextUser.photoURL || '').slice(0, 2048),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        setSyncStatus('error');
        handleFirestoreError(err, 'write', userPath);
      }

      const plannerPath = `planners/${nextUser.uid}`;
      unsubPlanner = onSnapshot(
        doc(fbDb, 'planners', nextUser.uid),
        (snap) => {
          const isFirstSnap = isInitialRemoteSnapRef.current;
          isInitialRemoteSnapRef.current = false;

          if (snap.exists()) {
            const data = snap.data();
            if (typeof data.stateJson === 'string') {
              const localJson = JSON.stringify(stateRef.current);
              if (data.stateJson === lastRemoteJsonRef.current || data.stateJson === localJson) {
                lastRemoteJsonRef.current = data.stateJson;
                remoteReadyRef.current = true;
                setSyncStatus('synced');
                return;
              }

              let parsed: unknown;
              try {
                parsed = JSON.parse(data.stateJson);
              } catch {
                remoteReadyRef.current = true;
                setSyncStatus('error');
                return;
              }

              const seed = buildSeedState();
              const validated = validateAndNormalizeState(parsed, seed, toDateKey());
              if (!validated.ok) {
                remoteReadyRef.current = true;
                setSyncStatus('error');
                return;
              }
              const rolledRemote = rolloverDay(validated.state, toDateKey()).state;

              // On initial sign-in, if this device already has saved edits differing from cloud,
              // ask before overwriting local data.
              if (isFirstSnap && hasSavedLocalRef.current && localJson !== data.stateJson) {
                const seedJson = JSON.stringify(seed);
                const isUntouchedSeed = localJson === seedJson;
                if (!isUntouchedSeed) {
                  setPendingSyncConflict({
                    remoteState: rolledRemote,
                    remoteJson: data.stateJson,
                    localSummary: summarizeState(stateRef.current),
                    remoteSummary: summarizeState(rolledRemote),
                  });
                  remoteReadyRef.current = false;
                  setSyncStatus('local');
                  return;
                }
              }

              lastRemoteJsonRef.current = data.stateJson;
              setState(rolledRemote);
            }
            remoteReadyRef.current = true;
            setSyncStatus('synced');
          } else {
            // First sign-in ever for this account: back up current local state to Firestore
            const serialized = JSON.stringify(stateRef.current);
            if (serialized.length <= 890000) {
              lastRemoteJsonRef.current = serialized;
              setDoc(doc(fbDb, 'planners', nextUser.uid), {
                uid: nextUser.uid,
                stateJson: serialized,
                schemaVersion: 1,
                updatedAt: serverTimestamp(),
              })
                .then(() => {
                  remoteReadyRef.current = true;
                  setSyncStatus('synced');
                })
                .catch((err) => {
                  setSyncStatus('error');
                  handleFirestoreError(err, 'create', plannerPath);
                });
            } else {
              remoteReadyRef.current = true;
              setSyncStatus('error');
            }
          }
        },
        (err) => {
          setSyncStatus('error');
          handleFirestoreError(err, 'get', plannerPath);
        }
      );
    });

    return () => {
      unsubPlanner?.();
      unsubAuth();
    };
  }, []);

  const resolveSyncConflict = useCallback(
    async (choice: 'cloud' | 'local') => {
      const conflict = pendingSyncConflict;
      setPendingSyncConflict(null);
      if (!conflict || !user || !db) return;

      if (choice === 'cloud') {
        lastRemoteJsonRef.current = conflict.remoteJson;
        setState(conflict.remoteState);
        remoteReadyRef.current = true;
        setSyncStatus('synced');
        notify('Loaded your cloud backup.');
      } else {
        const serialized = JSON.stringify(stateRef.current);
        if (serialized.length > 890000) {
          setSyncStatus('error');
          notify('Local data is too large to upload to cloud.');
          return;
        }
        setSyncStatus('syncing');
        lastRemoteJsonRef.current = serialized;
        try {
          await setDoc(doc(db, 'planners', user.uid), {
            uid: user.uid,
            stateJson: serialized,
            schemaVersion: 1,
            updatedAt: serverTimestamp(),
          });
          remoteReadyRef.current = true;
          setSyncStatus('synced');
          notify('Uploaded this device’s data to cloud.');
        } catch (err) {
          setSyncStatus('error');
          handleFirestoreError(err, 'update', `planners/${user.uid}`);
        }
      }
    },
    [pendingSyncConflict, user, notify]
  );

  // Debounced cloud sync on state changes when signed in
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user || !remoteReadyRef.current) return;
    const fbDb = db;
    const serialized = JSON.stringify(state);
    if (serialized === lastRemoteJsonRef.current) return;
    if (serialized.length > 890000) {
      setSyncStatus('error');
      return;
    }

    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      const plannerPath = `planners/${user.uid}`;
      lastRemoteJsonRef.current = serialized;
      setDoc(doc(fbDb, 'planners', user.uid), {
        uid: user.uid,
        stateJson: serialized,
        schemaVersion: 1,
        updatedAt: serverTimestamp(),
      })
        .then(() => setSyncStatus('synced'))
        .catch((err) => {
          setSyncStatus('error');
          handleFirestoreError(err, 'update', plannerPath);
        });
    }, 900);

    return () => window.clearTimeout(timer);
  }, [state, user]);

  // Apply theme, font preset, and motion level to root element
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.preferences.theme);
    root.setAttribute('data-font', state.preferences.fontPreset);
    root.setAttribute('data-motion', state.preferences.motionLevel);
  }, [state.preferences.theme, state.preferences.fontPreset, state.preferences.motionLevel]);

  const celebrate = useCallback(
    (intensity: 'tiny' | 'big' = 'tiny') => {
      if (state.preferences.motionLevel === 'gentle') return;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;
      const colors = ['#f6dde5', '#e8e1f7', '#ffc54f', '#dce9d9', '#b7d7f3'];
      confetti({
        particleCount: intensity === 'big' ? 75 : 24,
        spread: intensity === 'big' ? 78 : 52,
        origin: { y: intensity === 'big' ? 0.55 : 0.72 },
        colors,
        ticks: intensity === 'big' ? 210 : 120,
        scalar: intensity === 'big' ? 1.05 : 0.85,
      });
    },
    [state.preferences.motionLevel]
  );

  const awardXp = useCallback((amount: number) => {
    setState((prev) => ({
      ...prev,
      xpToday: Math.max(0, prev.xpToday + amount),
      totalXp: Math.max(0, prev.totalXp + amount),
    }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  // Natural-language Quick Capture parser (delegates to pure tested parseQuickCapture)
  const runQuickCapture = useCallback(
    (input: string): CaptureResult | null => {
      const parsed = parseQuickCapture(input, today, stateRef.current.preferences.currency);
      if (!parsed) return null;
      const raw = input.trim();

      if (parsed.kind === 'money') {
        const tx: Transaction = {
          id: createId('tx'),
          title: parsed.title,
          amount: parsed.amount,
          type: 'expense',
          category: parsed.category,
          date: today,
          time: new Date().toTimeString().slice(0, 5),
        };
        const result: CaptureResult = {
          tray: 'money',
          label: `${tx.title} · ${parsed.symbol}${parsed.amount}`,
          raw,
          createdAt: Date.now(),
        };
        setState((prev) => ({
          ...prev,
          transactions: [tx, ...prev.transactions],
          recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
        }));
        notify(`Filed ${parsed.symbol}${parsed.amount} to Money`);
        celebrate('tiny');
        return result;
      }

      if (parsed.kind === 'water') {
        const result: CaptureResult = {
          tray: 'habits',
          label: `Water · +${parsed.glasses} glass${parsed.glasses === 1 ? '' : 'es'}`,
          raw,
          createdAt: Date.now(),
        };
        const prevWater = stateRef.current.waterIntake[today] ?? 0;
        const goal = stateRef.current.preferences.waterGoal;
        const clampedWater = Math.max(0, Math.min(goal + 4, prevWater + parsed.glasses));
        const actualDelta = clampedWater - prevWater;
        setState((prev) => {
          const currentWater = prev.waterIntake[today] ?? 0;
          const nextWater = Math.max(0, Math.min(prev.preferences.waterGoal + 4, currentWater + parsed.glasses));
          const delta = nextWater - currentWater;
          const nextHabits = prev.habits.map((h) => {
            if (h.id !== 'h-water') return h;
            const done = nextWater >= h.targetValue;
            const completedDates = done
              ? h.completedDates.includes(today)
                ? h.completedDates
                : [...h.completedDates, today]
              : h.completedDates.filter((d) => d !== today);
            return {
              ...h,
              todayValue: nextWater,
              completedDates,
              streak: computeHabitStreak(completedDates, today),
            };
          });
          const updated = applyHabitStreakUpdate(
            {
              ...prev,
              waterIntake: { ...prev.waterIntake, [today]: nextWater },
              habits: nextHabits,
              xpToday: prev.xpToday + 5 * delta,
              totalXp: prev.totalXp + 5 * delta,
              recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
            },
            today
          );
          return updated;
        });
        notify(
          actualDelta > 0
            ? `Poured +${actualDelta} glass${actualDelta === 1 ? '' : 'es'} into Water`
            : 'Water glass is already full for today'
        );
        celebrate('tiny');
        return result;
      }

      if (parsed.kind === 'read') {
        const result: CaptureResult = {
          tray: 'habits',
          label: `Read · +${parsed.pages} pages`,
          raw,
          createdAt: Date.now(),
        };
        setState((prev) => {
          const firstReading = prev.books.find((b) => b.status === 'reading');
          const nextHabits = prev.habits.map((h) => {
            if (h.id !== 'h-read') return h;
            const nextVal = h.todayValue + parsed.pages;
            const done = nextVal >= h.targetValue;
            const completedDates = done
              ? h.completedDates.includes(today)
                ? h.completedDates
                : [...h.completedDates, today]
              : h.completedDates;
            return {
              ...h,
              todayValue: nextVal,
              completedDates,
              streak: computeHabitStreak(completedDates, today),
            };
          });
          return applyHabitStreakUpdate(
            {
              ...prev,
              habits: nextHabits,
              books: firstReading
                ? prev.books.map((b) =>
                    b.id === firstReading.id
                      ? {
                          ...b,
                          currentPage: Math.min(b.totalPages, b.currentPage + parsed.pages),
                          status: b.currentPage + parsed.pages >= b.totalPages ? 'completed' : b.status,
                        }
                      : b
                  )
                : prev.books,
              xpToday: prev.xpToday + 10,
              totalXp: prev.totalXp + 10,
              recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
            },
            today
          );
        });
        notify(`Logged +${parsed.pages} pages to Habits & Library`);
        celebrate('tiny');
        return result;
      }

      if (parsed.kind === 'calendar') {
        const ev: CalendarEvent = {
          id: createId('ev'),
          title: parsed.title,
          date: parsed.date,
          time: parsed.time,
          category: parsed.category,
        };
        const result: CaptureResult = {
          tray: 'calendar',
          label: `${ev.title} · ${parsed.dayLabel} ${parsed.displayTime}`,
          raw,
          createdAt: Date.now(),
        };
        setState((prev) => ({
          ...prev,
          events: [...prev.events, ev],
          recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
        }));
        notify(`Scheduled "${ev.title}" on Calendar`);
        celebrate('tiny');
        return result;
      }

      if (parsed.kind === 'habit') {
        const kw = parsed.keyword.toLowerCase();
        const result: CaptureResult = {
          tray: 'habits',
          label: `${kw.charAt(0).toUpperCase() + kw.slice(1)} · Logged`,
          raw,
          createdAt: Date.now(),
        };
        setState((prev) => {
          let newlyCompleted = false;
          const nextHabits = prev.habits.map((h) => {
            if (!h.name.toLowerCase().includes(kw.slice(0, 3))) return h;
            if (h.completedDates.includes(today)) return h;
            newlyCompleted = true;
            const completedDates = [...h.completedDates, today];
            return {
              ...h,
              todayValue: h.targetValue,
              completedDates,
              streak: computeHabitStreak(completedDates, today),
            };
          });
          return applyHabitStreakUpdate(
            {
              ...prev,
              habits: nextHabits,
              xpToday: newlyCompleted ? prev.xpToday + 15 : prev.xpToday,
              totalXp: newlyCompleted ? prev.totalXp + 15 : prev.totalXp,
              recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
            },
            today
          );
        });
        notify(`Marked "${parsed.keyword}" in Habits`);
        celebrate('tiny');
        return result;
      }

      const task: PriorityTask = {
        id: createId('task'),
        title: parsed.title,
        completed: false,
        category: 'life',
      };
      const result: CaptureResult = {
        tray: 'todo',
        label: task.title,
        raw,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        priorities: [task, ...prev.priorities],
        recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
      }));
      notify(`Added "${task.title}" to Today`);
      return result;
    },
    [today, notify, celebrate, applyHabitStreakUpdate]
  );

  const addPriority = useCallback(
    (title: string, category: PriorityTask['category'] = 'life', dueTime?: string) => {
      const clean = title.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        priorities: [{ id: createId('p'), title: clean, completed: false, category, dueTime }, ...prev.priorities],
      }));
      notify('Added to today');
    },
    [notify]
  );

  const togglePriority = useCallback(
    (id: string) => {
      const target = stateRef.current.priorities.find((p) => p.id === id);
      if (!target) return;
      const markingDone = !target.completed;
      setState((prev) => ({
        ...prev,
        priorities: prev.priorities.map((p) =>
          p.id === id ? { ...p, completed: markingDone } : p
        ),
        xpToday: markingDone ? prev.xpToday + 10 : Math.max(0, prev.xpToday - 10),
        totalXp: markingDone ? prev.totalXp + 10 : Math.max(0, prev.totalXp - 10),
      }));
      if (markingDone) {
        const allWillBeDone = stateRef.current.priorities.every((p) => (p.id === id ? true : p.completed));
        if (allWillBeDone) {
          celebrate('big');
          notify('Every little priority done for today!');
        } else {
          celebrate('tiny');
        }
      }
    },
    [celebrate, notify]
  );

  const deletePriority = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      priorities: prev.priorities.filter((p) => p.id !== id),
    }));
  }, []);

  const pourWater = useCallback(
    (delta = 1) => {
      const current = stateRef.current.waterIntake[today] ?? 0;
      const goal = stateRef.current.preferences.waterGoal;
      const next = Math.max(0, Math.min(goal + 4, current + delta));
      const actualDelta = next - current;
      if (actualDelta === 0) return;

      setState((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== 'h-water') return h;
          const done = next >= h.targetValue;
          const completedDates = done
            ? h.completedDates.includes(today)
              ? h.completedDates
              : [...h.completedDates, today]
            : h.completedDates.filter((d) => d !== today);
          return {
            ...h,
            todayValue: next,
            completedDates,
            streak: computeHabitStreak(completedDates, today),
          };
        });
        return applyHabitStreakUpdate(
          {
            ...prev,
            waterIntake: { ...prev.waterIntake, [today]: next },
            habits: nextHabits,
            xpToday: Math.max(0, prev.xpToday + 5 * actualDelta),
            totalXp: Math.max(0, prev.totalXp + 5 * actualDelta),
          },
          today
        );
      });

      if (actualDelta > 0 && current < goal && next >= goal) {
        celebrate('big');
        notify('Hydration goal filled for today!');
      }
    },
    [today, celebrate, notify, applyHabitStreakUpdate]
  );

  const setSleepHours = useCallback(
    (hours: number, date = today) => {
      const clamped = Math.max(3, Math.min(11, Math.round(hours * 4) / 4));
      setState((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== 'h-sleep') return h;
          const done = clamped >= 7.5;
          const completedDates =
            date === today
              ? done
                ? h.completedDates.includes(today)
                  ? h.completedDates
                  : [...h.completedDates, today]
                : h.completedDates.filter((d) => d !== today)
              : h.completedDates;
          return {
            ...h,
            todayValue: date === today ? clamped : h.todayValue,
            completedDates,
            streak: computeHabitStreak(completedDates, today),
          };
        });
        return applyHabitStreakUpdate(
          {
            ...prev,
            sleepLog: { ...prev.sleepLog, [date]: clamped },
            habits: nextHabits,
          },
          today
        );
      });
    },
    [today, applyHabitStreakUpdate]
  );

  const setMood = useCallback(
    (mood: MoodId, date = today) => {
      const alreadyLogged = Boolean(stateRef.current.moodLog[date]);
      setState((prev) => ({
        ...prev,
        moodLog: { ...prev.moodLog, [date]: mood },
      }));
      if (!alreadyLogged) awardXp(5);
      notify(`Mood saved as ${mood}`);
    },
    [today, awardXp, notify]
  );

  const logMeditation = useCallback(
    (minutes: number) => {
      setState((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== 'h-meditate') return h;
          const nextVal = h.todayValue + minutes;
          const completedDates =
            nextVal >= h.targetValue && !h.completedDates.includes(today)
              ? [...h.completedDates, today]
              : h.completedDates;
          return {
            ...h,
            todayValue: nextVal,
            completedDates,
            streak: computeHabitStreak(completedDates, today),
          };
        });
        return applyHabitStreakUpdate(
          {
            ...prev,
            meditationMinutes: prev.meditationMinutes + minutes,
            habits: nextHabits,
            xpToday: prev.xpToday + 15,
            totalXp: prev.totalXp + 15,
          },
          today
        );
      });
      celebrate('tiny');
      notify(`+${minutes} min quiet breathing logged`);
    },
    [today, celebrate, notify, applyHabitStreakUpdate]
  );

  const toggleHabitToday = useCallback(
    (id: string) => {
      const target = stateRef.current.habits.find((h) => h.id === id);
      if (!target) return;
      const wasDone = target.completedDates.includes(today);
      const nowDone = !wasDone;

      setState((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== id) return h;
          const completedDates = nowDone
            ? h.completedDates.includes(today)
              ? h.completedDates
              : [...h.completedDates, today]
            : h.completedDates.filter((d) => d !== today);
          return {
            ...h,
            todayValue: nowDone ? h.targetValue : 0,
            completedDates,
            streak: computeHabitStreak(completedDates, today),
          };
        });
        const xpDelta = nowDone ? 15 : -15;
        return applyHabitStreakUpdate(
          {
            ...prev,
            habits: nextHabits,
            waterIntake:
              target.id === 'h-water'
                ? { ...prev.waterIntake, [today]: nowDone ? target.targetValue : 0 }
                : prev.waterIntake,
            xpToday: Math.max(0, prev.xpToday + xpDelta),
            totalXp: Math.max(0, prev.totalXp + xpDelta),
          },
          today
        );
      });

      if (nowDone) {
        const allWillBeDone = stateRef.current.habits.every((h) =>
          h.id === id ? true : h.completedDates.includes(today)
        );
        if (allWillBeDone) {
          celebrate('big');
          notify('All daily rituals are in bloom!');
        } else {
          celebrate('tiny');
        }
      }
    },
    [today, celebrate, notify, applyHabitStreakUpdate]
  );

  const incrementHabit = useCallback(
    (id: string, delta: number) => {
      const target = stateRef.current.habits.find((h) => h.id === id);
      if (!target) return;
      const wasDone = target.completedDates.includes(today);
      const nextVal = Math.max(0, target.todayValue + delta);
      const nowDone = nextVal >= target.targetValue;
      const xpDelta = nowDone && !wasDone ? 15 : !nowDone && wasDone ? -15 : 0;

      setState((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== id) return h;
          const completedDates = nowDone
            ? h.completedDates.includes(today)
              ? h.completedDates
              : [...h.completedDates, today]
            : h.completedDates.filter((d) => d !== today);
          return {
            ...h,
            todayValue: nextVal,
            completedDates,
            streak: computeHabitStreak(completedDates, today),
          };
        });
        return applyHabitStreakUpdate(
          {
            ...prev,
            habits: nextHabits,
            waterIntake:
              id === 'h-water' ? { ...prev.waterIntake, [today]: nextVal } : prev.waterIntake,
            xpToday: Math.max(0, prev.xpToday + xpDelta),
            totalXp: Math.max(0, prev.totalXp + xpDelta),
          },
          today
        );
      });

      if (nowDone && !wasDone) {
        celebrate('tiny');
        notify(`${target.name} is in bloom!`);
      }
    },
    [today, celebrate, notify, applyHabitStreakUpdate]
  );

  const addHabit = useCallback(
    (habit: Omit<HabitItem, 'id' | 'completedDates' | 'todayValue' | 'streak'>) => {
      setState((prev) => ({
        ...prev,
        habits: [
          ...prev.habits,
          { ...habit, id: createId('h'), completedDates: [], todayValue: 0, streak: 0 },
        ],
      }));
      notify(`Planted "${habit.name}" in your garden`);
    },
    [notify]
  );

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
  }, []);

  const useStreakFreeze = useCallback(() => {
    if (stateRef.current.streakFreezes <= 0) return;
    setState((prev) => {
      if (prev.streakFreezes <= 0) return prev;
      return { ...prev, streakFreezes: prev.streakFreezes - 1 };
    });
    notify('Used a saved rest day. Streak protected gently.');
  }, [notify]);

  const addEvent = useCallback(
    (event: Omit<CalendarEvent, 'id'>) => {
      setState((prev) => ({
        ...prev,
        events: [...prev.events, { ...event, id: createId('ev') }],
      }));
      notify(`Added "${event.title}" to calendar`);
    },
    [notify]
  );

  const deleteEvent = useCallback((id: string) => {
    setState((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
  }, []);

  // Place one of "Things that never make it in" into the first open slot of the week
  const placeChipInWeek = useCallback(
    (chipId: string) => {
      const chip = stateRef.current.unscheduledChips.find((c) => c.id === chipId);
      if (!chip) return;
      if (stateRef.current.timeBlocks.some((tb) => tb.chipId === chipId)) return;

      let chosenDay = 2;
      let chosenStart = 17;
      outer: for (let d = 0; d < 7; d++) {
        for (let h = 11; h <= 19 - chip.hours + 1; h++) {
          const clash = stateRef.current.timeBlocks.some(
            (tb) =>
              tb.dayIndex === d &&
              !(h + chip.hours <= tb.startHour || h >= tb.startHour + tb.duration)
          );
          if (!clash) {
            chosenDay = d;
            chosenStart = h;
            break outer;
          }
        }
      }
      setState((prev) => ({
        ...prev,
        timeBlocks: [
          ...prev.timeBlocks,
          {
            id: createId('tb'),
            chipId: chip.id,
            dayIndex: chosenDay,
            startHour: chosenStart,
            duration: chip.hours,
            title: chip.title,
            color: chip.color,
            fixed: false,
          },
        ],
      }));
      celebrate('tiny');
      notify(`Made space for "${chip.title}"`);
    },
    [celebrate, notify]
  );

  const removeTimeBlock = useCallback((blockId: string) => {
    setState((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.filter((tb) => tb.id !== blockId || tb.fixed),
    }));
  }, []);

  const saveWeeklyReset = useCallback(
    (reset: WeeklyReset) => {
      setState((prev) => ({
        ...prev,
        weeklyReset: { ...reset, closedDate: today },
      }));
      celebrate('big');
      notify('Week gently closed.');
    },
    [today, celebrate, notify]
  );

  const addJournalEntry = useCallback(
    (entry: Omit<JournalEntry, 'id'>) => {
      setState((prev) => ({
        ...prev,
        journalEntries: [{ ...entry, id: createId('j') }, ...prev.journalEntries],
        xpToday: prev.xpToday + 15,
        totalXp: prev.totalXp + 15,
      }));
      celebrate('tiny');
      notify('Saved to your diary');
    },
    [celebrate, notify]
  );

  const updateJournalEntry = useCallback((id: string, patch: Partial<JournalEntry>) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
  }, []);

  const deleteJournalEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((j) => j.id !== id),
    }));
  }, []);

  const updateThreeGoodThings = useCallback(
    (items: string[], date = today) => {
      setState((prev) => ({
        ...prev,
        threeGoodThings: { ...prev.threeGoodThings, [date]: items },
      }));
    },
    [today]
  );

  const addBook = useCallback(
    (book: Omit<BookItem, 'id'>) => {
      setState((prev) => ({
        ...prev,
        books: [{ ...book, id: createId('b') }, ...prev.books],
      }));
      notify(`Shelved "${book.title}"`);
    },
    [notify]
  );

  const updateBook = useCallback(
    (id: string, patch: Partial<BookItem>) => {
      const target = stateRef.current.books.find((b) => b.id === id);
      const finishedNow =
        target &&
        patch.currentPage !== undefined &&
        patch.currentPage >= target.totalPages &&
        target.status !== 'completed';

      setState((prev) => ({
        ...prev,
        books: prev.books.map((b) => {
          if (b.id !== id) return b;
          const updated = { ...b, ...patch };
          if (patch.currentPage !== undefined && updated.currentPage >= updated.totalPages && b.status !== 'completed') {
            updated.status = 'completed';
            updated.currentPage = updated.totalPages;
          }
          return updated;
        }),
      }));

      if (finishedNow && target) {
        celebrate('big');
        notify(`Finished "${target.title}"!`);
      }
    },
    [celebrate, notify]
  );

  const deleteBook = useCallback((id: string) => {
    setState((prev) => ({ ...prev, books: prev.books.filter((b) => b.id !== id) }));
  }, []);

  const addTransaction = useCallback(
    (tx: Omit<Transaction, 'id'>) => {
      setState((prev) => ({
        ...prev,
        transactions: [{ ...tx, id: createId('t') }, ...prev.transactions],
      }));
      notify(`${tx.type === 'expense' ? 'Logged' : 'Added'} ${tx.title}`);
    },
    [notify]
  );

  const deleteTransaction = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  }, []);

  const contributeJar = useCallback(
    (id: string, amount: number) => {
      const target = stateRef.current.savingsJars.find((j) => j.id === id);
      if (!target) return;
      const next = Math.min(target.goal, Math.max(0, target.current + amount));
      setState((prev) => ({
        ...prev,
        savingsJars: prev.savingsJars.map((j) => (j.id === id ? { ...j, current: next } : j)),
      }));
      if (next >= target.goal && target.current < target.goal) {
        celebrate('big');
        notify(`"${target.name}" jar is completely full!`);
      } else if (amount > 0) {
        celebrate('tiny');
      }
    },
    [celebrate, notify]
  );

  const addVisionItem = useCallback(
    (item: Omit<VisionItem, 'id'>) => {
      setState((prev) => ({
        ...prev,
        visionItems: [{ ...item, id: createId('v') }, ...prev.visionItems],
      }));
      notify(`Pinned "${item.title}"`);
    },
    [notify]
  );

  const updateVisionItem = useCallback((id: string, patch: Partial<VisionItem>) => {
    setState((prev) => ({
      ...prev,
      visionItems: prev.visionItems.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  }, []);

  const deleteVisionItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      visionItems: prev.visionItems.filter((v) => v.id !== id),
    }));
  }, []);

  const addNote = useCallback(
    (title: string, body: string) => {
      setState((prev) => ({
        ...prev,
        notes: [
          { id: createId('n'), title: title.trim() || 'Untitled note', body, updatedAt: today },
          ...prev.notes,
        ],
      }));
    },
    [today]
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<QuickNote>) => {
      setState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: today } : n)),
      }));
    },
    [today]
  );

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError('Cloud sync is not configured in this build. Running locally.');
      return;
    }
    setAuthError(null);
    if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
      const standaloneUrl = new URL(window.location.href);
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in to Liferoom.');
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setAuthError('popup-fallback');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Sign-in could not be completed.');
      }
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setPendingSyncConflict(null);
      notify('Signed out. Your local copy stays safe here.');
    } catch {
      notify('Could not sign out right now.');
    }
  }, [notify]);

  const exportJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importJson = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(raw);
        const validated = validateAndNormalizeState(parsed, buildSeedState(), today);
        if (!validated.ok) {
          notify(validated.error);
          return validated;
        }
        const rolled = rolloverDay(validated.state, today).state;
        setState(rolled);
        notify('Sanctuary backup restored');
        return { ok: true };
      } catch {
        const msg = 'That file is not valid JSON.';
        notify(msg);
        return { ok: false, error: msg };
      }
    },
    [today, notify]
  );

  const startBlank = useCallback(() => {
    setState((prev) => ({
      preferences: { ...prev.preferences },
      lastActiveDate: today,
      lastStreakDate: undefined,
      freezeEarnedAtStreak: 0,
      streakDays: 0,
      streakFreezes: 1,
      xpToday: 0,
      totalXp: 0,
      priorities: [],
      events: [],
      unscheduledChips: prev.unscheduledChips,
      timeBlocks: [],
      habits: [],
      journalEntries: [],
      threeGoodThings: {},
      moodLog: {},
      sleepLog: {},
      waterIntake: {},
      meditationMinutes: 0,
      books: [],
      transactions: [],
      savingsJars: [],
      budgetCategories: prev.budgetCategories,
      visionItems: [],
      notes: [],
      weeklyReset: { wentWell: '', canWait: '', whatsNext: '' },
      recentCaptures: [],
    }));
    notify('Started fresh — your blank sanctuary is ready.');
  }, [today, notify]);

  const resetAllData = useCallback(() => {
    const fresh = buildSeedState();
    setState(fresh);
    notify('Sample sanctuary restored');
  }, [notify]);

  return (
    <PlannerContext.Provider
      value={{
        state,
        today,
        activePage,
        setActivePage,
        quickCaptureOpen,
        setQuickCaptureOpen,
        toasts,
        notify,
        celebrate,
        updatePreferences,
        runQuickCapture,
        addPriority,
        togglePriority,
        deletePriority,
        pourWater,
        setSleepHours,
        setMood,
        logMeditation,
        toggleHabitToday,
        incrementHabit,
        addHabit,
        deleteHabit,
        useStreakFreeze,
        addEvent,
        deleteEvent,
        placeChipInWeek,
        removeTimeBlock,
        saveWeeklyReset,
        addJournalEntry,
        updateJournalEntry,
        deleteJournalEntry,
        updateThreeGoodThings,
        addBook,
        updateBook,
        deleteBook,
        addTransaction,
        deleteTransaction,
        contributeJar,
        addVisionItem,
        updateVisionItem,
        deleteVisionItem,
        addNote,
        updateNote,
        deleteNote,
        firebaseEnabled: isFirebaseConfigured,
        user,
        authLoading,
        syncStatus,
        authError,
        pendingSyncConflict,
        resolveSyncConflict,
        signInWithGoogle,
        signOutUser,
        exportJson,
        importJson,
        startBlank,
        resetAllData,
      }}
    >
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
