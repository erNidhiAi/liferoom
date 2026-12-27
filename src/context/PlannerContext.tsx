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
import { auth, db, googleProvider, handleFirestoreError } from '../firebase';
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

const STORAGE_KEY = 'liferoom_planner_state_v3';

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
  user: User | null;
  authLoading: boolean;
  syncStatus: 'local' | 'syncing' | 'synced' | 'error';
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  // Data
  exportJson: () => string;
  importJson: (raw: string) => boolean;
  startBlank: () => void;
  resetAllData: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function loadState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedState();
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    const seed = buildSeedState();
    return {
      ...seed,
      ...parsed,
      preferences: { ...seed.preferences, ...(parsed.preferences || {}) },
    };
  } catch {
    return buildSeedState();
  }
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlannerState>(() => loadState());
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [authError, setAuthError] = useState<string | null>(null);
  const lastRemoteJsonRef = useRef<string | null>(null);
  const remoteReadyRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const today = toDateKey();

  // Persist to localStorage immediately for fast offline-first feel
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Firebase Auth & scoped Firestore listener
  useEffect(() => {
    let unsubPlanner: Unsubscribe | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      unsubPlanner?.();
      unsubPlanner = null;
      remoteReadyRef.current = false;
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
          doc(db, 'users', nextUser.uid),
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
        doc(db, 'planners', nextUser.uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (typeof data.stateJson === 'string') {
              if (data.stateJson !== lastRemoteJsonRef.current) {
                try {
                  const parsed = JSON.parse(data.stateJson) as Partial<PlannerState>;
                  const seed = buildSeedState();
                  lastRemoteJsonRef.current = data.stateJson;
                  setState({
                    ...seed,
                    ...parsed,
                    preferences: { ...seed.preferences, ...(parsed.preferences || {}) },
                  });
                } catch {
                  // Ignore malformed remote JSON
                }
              }
            }
            remoteReadyRef.current = true;
            setSyncStatus('synced');
          } else {
            // First sign-in: back up current local sanctuary state to Firestore
            const serialized = JSON.stringify(stateRef.current);
            if (serialized.length <= 890000) {
              lastRemoteJsonRef.current = serialized;
              setDoc(doc(db, 'planners', nextUser.uid), {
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

  // Debounced cloud sync on state changes when signed in
  useEffect(() => {
    if (!user || !remoteReadyRef.current) return;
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
      setDoc(doc(db, 'planners', user.uid), {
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

  const notify = useCallback((text: string) => {
    const id = createId('toast');
    setToasts((prev) => {
      if (prev.some((t) => t.text === text)) return prev;
      return [...prev.slice(-2), { id, text }];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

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

  // Natural-language Quick Capture parser (gentle Liferoom filing)
  const runQuickCapture = useCallback(
    (input: string): CaptureResult | null => {
      const trimmed = input.trim();
      if (!trimmed) return null;

      // Money pattern: ₹180, $42, €12, £8, ¥500, Rs. 250
      const moneyMatch = trimmed.match(/(?:([₹$€£¥])|rs\.?\s*)\s*(\d+(?:\.\d{1,2})?)/i);
      if (moneyMatch) {
        const matchedSym = moneyMatch[1] || (trimmed.toLowerCase().includes('rs') ? '₹' : state.preferences.currency);
        const amount = parseFloat(moneyMatch[2]);
        const label = trimmed.replace(moneyMatch[0], '').trim() || 'Quick expense';
        const tx: Transaction = {
          id: createId('tx'),
          title: label.charAt(0).toUpperCase() + label.slice(1),
          amount,
          type: 'expense',
          category: /coffee|latte|matcha|chai|tea|bun/i.test(label)
            ? 'Coffee & Treats'
            : /grocer|market|milk|fruit|sabzi|veg/i.test(label)
              ? 'Groceries'
              : /dinner|lunch|ramen|takeaway|food|swiggy|zomato/i.test(label)
                ? 'Dining'
                : /metro|train|cab|auto|uber|bus/i.test(label)
                  ? 'Transit'
                  : 'Home',
          date: today,
          time: new Date().toTimeString().slice(0, 5),
        };
        const result: CaptureResult = {
          tray: 'money',
          label: `${tx.title} · ${matchedSym}${amount}`,
          raw: trimmed,
          createdAt: Date.now(),
        };
        setState((prev) => ({
          ...prev,
          transactions: [tx, ...prev.transactions],
          recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
        }));
        notify(`Filed ${matchedSym}${amount} to Money`);
        celebrate('tiny');
        return result;
      }

      // Water pattern
      const waterMatch = trimmed.match(/(?:drank|drink|water)\D*(\d+)?/i);
      if (waterMatch && /water|glass|glasses/i.test(trimmed)) {
        const glasses = waterMatch[1] ? parseInt(waterMatch[1], 10) : 1;
        const result: CaptureResult = {
          tray: 'habits',
          label: `Water · +${glasses} glass${glasses === 1 ? '' : 'es'}`,
          raw: trimmed,
          createdAt: Date.now(),
        };
        setState((prev) => {
          const nextWater = (prev.waterIntake[today] ?? 0) + glasses;
          return {
            ...prev,
            waterIntake: { ...prev.waterIntake, [today]: nextWater },
            habits: prev.habits.map((h) =>
              h.id === 'h-water' ? { ...h, todayValue: nextWater } : h
            ),
            xpToday: prev.xpToday + 5 * glasses,
            totalXp: prev.totalXp + 5 * glasses,
            recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
          };
        });
        notify(`Poured +${glasses} glass into Water`);
        celebrate('tiny');
        return result;
      }

      // Reading / pages habit pattern
      const readMatch = trimmed.match(/read\D*(\d+)\s*pages?/i);
      if (readMatch) {
        const pages = parseInt(readMatch[1], 10);
        const result: CaptureResult = {
          tray: 'habits',
          label: `Read · +${pages} pages`,
          raw: trimmed,
          createdAt: Date.now(),
        };
        setState((prev) => {
          const firstReading = prev.books.find((b) => b.status === 'reading');
          return {
            ...prev,
            habits: prev.habits.map((h) =>
              h.id === 'h-read' ? { ...h, todayValue: h.todayValue + pages } : h
            ),
            books: firstReading
              ? prev.books.map((b) =>
                  b.id === firstReading.id
                    ? { ...b, currentPage: Math.min(b.totalPages, b.currentPage + pages) }
                    : b
                )
              : prev.books,
            xpToday: prev.xpToday + 10,
            totalXp: prev.totalXp + 10,
            recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
          };
        });
        notify(`Logged +${pages} pages to Habits & Library`);
        celebrate('tiny');
        return result;
      }

      // Calendar pattern: mentions day/time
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
            const dt = new Date();
            dt.setDate(dt.getDate() + 1);
            targetDate = toDateKey(dt);
          } else if (word !== 'today') {
            const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
            const targetIdx = weekdays.indexOf(word);
            const dt = new Date();
            let diff = targetIdx - dt.getDay();
            if (diff <= 0) diff += 7;
            dt.setDate(dt.getDate() + diff);
            targetDate = toDateKey(dt);
          }
        }
        const title = trimmed
          .replace(timeMatch?.[0] || '', '')
          .replace(dayMatch?.[0] || '', '')
          .trim();
        const ev: CalendarEvent = {
          id: createId('ev'),
          title: title ? title.charAt(0).toUpperCase() + title.slice(1) : trimmed,
          date: targetDate,
          time: formattedTime,
          category: /dentist|doctor|gym|walk|yoga/i.test(trimmed) ? 'wellness' : 'personal',
        };
        const result: CaptureResult = {
          tray: 'calendar',
          label: `${ev.title} · ${dayMatch ? dayMatch[1] : 'Today'} ${timeMatch ? timeMatch[0] : formattedTime}`,
          raw: trimmed,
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

      // Default: Habit check if matches gym/run/meditate, else To-Do
      if (/^(gym|run|walk|yoga|stretch|meditate|journal)$/i.test(trimmed)) {
        const result: CaptureResult = {
          tray: 'habits',
          label: `${trimmed.charAt(0).toUpperCase() + trimmed.slice(1)} · Logged`,
          raw: trimmed,
          createdAt: Date.now(),
        };
        setState((prev) => ({
          ...prev,
          habits: prev.habits.map((h) =>
            h.name.toLowerCase().includes(trimmed.toLowerCase().slice(0, 3))
              ? {
                  ...h,
                  todayValue: h.targetValue,
                  completedDates: h.completedDates.includes(today)
                    ? h.completedDates
                    : [...h.completedDates, today],
                }
              : h
          ),
          xpToday: prev.xpToday + 15,
          totalXp: prev.totalXp + 15,
          recentCaptures: [result, ...prev.recentCaptures].slice(0, 12),
        }));
        notify(`Marked "${trimmed}" in Habits`);
        celebrate('tiny');
        return result;
      }

      const task: PriorityTask = {
        id: createId('task'),
        title: trimmed.charAt(0).toUpperCase() + trimmed.slice(1),
        completed: false,
        category: 'life',
      };
      const result: CaptureResult = {
        tray: 'todo',
        label: task.title,
        raw: trimmed,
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
    [today, notify, celebrate, state.preferences.currency]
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
      setState((prev) => {
        const nextPriorities = prev.priorities.map((p) =>
          p.id === id ? { ...p, completed: !p.completed } : p
        );
        const toggled = nextPriorities.find((p) => p.id === id);
        if (toggled?.completed) {
          const allDone = nextPriorities.length > 0 && nextPriorities.every((p) => p.completed);
          if (allDone) {
            celebrate('big');
            notify('Every little priority done for today!');
          } else {
            celebrate('tiny');
          }
        }
        return {
          ...prev,
          priorities: nextPriorities,
          xpToday: toggled?.completed ? prev.xpToday + 10 : Math.max(0, prev.xpToday - 10),
          totalXp: toggled?.completed ? prev.totalXp + 10 : Math.max(0, prev.totalXp - 10),
        };
      });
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
      setState((prev) => {
        const current = prev.waterIntake[today] ?? 0;
        const next = Math.max(0, Math.min(prev.preferences.waterGoal + 4, current + delta));
        if (delta > 0 && current < prev.preferences.waterGoal && next >= prev.preferences.waterGoal) {
          celebrate('big');
          notify('Hydration goal filled for today!');
        }
        return {
          ...prev,
          waterIntake: { ...prev.waterIntake, [today]: next },
          habits: prev.habits.map((h) => {
            if (h.id !== 'h-water') return h;
            const done = next >= h.targetValue;
            return {
              ...h,
              todayValue: next,
              completedDates: done
                ? h.completedDates.includes(today)
                  ? h.completedDates
                  : [...h.completedDates, today]
                : h.completedDates.filter((d) => d !== today),
            };
          }),
          xpToday: delta > 0 ? prev.xpToday + 5 : prev.xpToday,
          totalXp: delta > 0 ? prev.totalXp + 5 : prev.totalXp,
        };
      });
    },
    [today, celebrate, notify]
  );

  const setSleepHours = useCallback(
    (hours: number, date = today) => {
      const clamped = Math.max(3, Math.min(11, Math.round(hours * 4) / 4));
      setState((prev) => ({
        ...prev,
        sleepLog: { ...prev.sleepLog, [date]: clamped },
        habits: prev.habits.map((h) => {
          if (h.id !== 'h-sleep') return h;
          const done = clamped >= 7.5;
          return {
            ...h,
            todayValue: clamped,
            completedDates:
              date === today
                ? done
                  ? h.completedDates.includes(today)
                    ? h.completedDates
                    : [...h.completedDates, today]
                  : h.completedDates.filter((d) => d !== today)
                : h.completedDates,
          };
        }),
      }));
    },
    [today]
  );

  const setMood = useCallback(
    (mood: MoodId, date = today) => {
      setState((prev) => ({
        ...prev,
        moodLog: { ...prev.moodLog, [date]: mood },
      }));
      awardXp(5);
      notify(`Mood saved as ${mood}`);
    },
    [today, awardXp, notify]
  );

  const logMeditation = useCallback(
    (minutes: number) => {
      setState((prev) => ({
        ...prev,
        meditationMinutes: prev.meditationMinutes + minutes,
        habits: prev.habits.map((h) => {
          if (h.id !== 'h-meditate') return h;
          const next = h.todayValue + minutes;
          return {
            ...h,
            todayValue: next,
            completedDates:
              next >= h.targetValue && !h.completedDates.includes(today)
                ? [...h.completedDates, today]
                : h.completedDates,
          };
        }),
        xpToday: prev.xpToday + 15,
        totalXp: prev.totalXp + 15,
      }));
      celebrate('tiny');
      notify(`+${minutes} min quiet breathing logged`);
    },
    [today, celebrate, notify]
  );

  const toggleHabitToday = useCallback(
    (id: string) => {
      setState((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== id) return h;
          const isDone = h.completedDates.includes(today);
          if (isDone) {
            return {
              ...h,
              todayValue: 0,
              streak: Math.max(0, h.streak - 1),
              completedDates: h.completedDates.filter((d) => d !== today),
            };
          }
          celebrate('tiny');
          return {
            ...h,
            todayValue: h.targetValue,
            streak: h.streak + 1,
            completedDates: [...h.completedDates, today],
          };
        });
        const allDone = nextHabits.every((h) => h.completedDates.includes(today));
        if (allDone) {
          celebrate('big');
          notify('All daily rituals are in bloom!');
        }
        return {
          ...prev,
          habits: nextHabits,
          xpToday: prev.xpToday + 15,
          totalXp: prev.totalXp + 15,
        };
      });
    },
    [today, celebrate, notify]
  );

  const incrementHabit = useCallback(
    (id: string, delta: number) => {
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== id) return h;
          const nextVal = Math.max(0, h.todayValue + delta);
          const done = nextVal >= h.targetValue;
          if (done && !h.completedDates.includes(today)) {
            celebrate('tiny');
            notify(`${h.name} is in bloom!`);
          }
          return {
            ...h,
            todayValue: nextVal,
            completedDates: done
              ? h.completedDates.includes(today)
                ? h.completedDates
                : [...h.completedDates, today]
              : h.completedDates.filter((d) => d !== today),
          };
        }),
      }));
    },
    [today, celebrate, notify]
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
    setState((prev) => {
      if (prev.streakFreezes <= 0) return prev;
      notify('Used a saved rest day. Streak protected gently.');
      return { ...prev, streakFreezes: prev.streakFreezes - 1 };
    });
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
      setState((prev) => {
        const chip = prev.unscheduledChips.find((c) => c.id === chipId);
        if (!chip) return prev;
        if (prev.timeBlocks.some((tb) => tb.chipId === chipId)) {
          return prev;
        }
        // Find an open slot across Mon..Sun
        let chosenDay = 2;
        let chosenStart = 17;
        outer: for (let d = 0; d < 7; d++) {
          for (let h = 11; h <= 19 - chip.hours + 1; h++) {
            const clash = prev.timeBlocks.some(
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
        celebrate('tiny');
        notify(`Made space for "${chip.title}"`);
        return {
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
        };
      });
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
      setState((prev) => {
        const nextBooks = prev.books.map((b) => {
          if (b.id !== id) return b;
          const updated = { ...b, ...patch };
          if (patch.currentPage !== undefined && updated.currentPage >= updated.totalPages && b.status !== 'completed') {
            updated.status = 'completed';
            updated.currentPage = updated.totalPages;
            celebrate('big');
            notify(`Finished "${updated.title}"!`);
          }
          return updated;
        });
        return { ...prev, books: nextBooks };
      });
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
      setState((prev) => ({
        ...prev,
        savingsJars: prev.savingsJars.map((j) => {
          if (j.id !== id) return j;
          const next = Math.min(j.goal, Math.max(0, j.current + amount));
          if (next >= j.goal && j.current < j.goal) {
            celebrate('big');
            notify(`"${j.name}" jar is completely full!`);
          } else if (amount > 0) {
            celebrate('tiny');
          }
          return { ...j, current: next };
        }),
      }));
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

  const addNote = useCallback((title: string, body: string) => {
    setState((prev) => ({
      ...prev,
      notes: [
        { id: createId('n'), title: title.trim() || 'Untitled note', body, updatedAt: today },
        ...prev.notes,
      ],
    }));
  }, [today]);

  const updateNote = useCallback((id: string, patch: Partial<QuickNote>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: today } : n)),
    }));
  }, [today]);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
      const standaloneUrl = new URL(window.location.href);
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in — syncing across your devices.');
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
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
    try {
      await signOut(auth);
      notify('Signed out. Your local copy stays safe here.');
    } catch {
      notify('Could not sign out right now.');
    }
  }, [notify]);

  const exportJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importJson = useCallback(
    (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as PlannerState;
        if (!parsed || !parsed.preferences) return false;
        setState(parsed);
        notify('Sanctuary backup restored');
        return true;
      } catch {
        return false;
      }
    },
    [notify]
  );

  const startBlank = useCallback(() => {
    setState((prev) => ({
      preferences: { ...prev.preferences },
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
  }, [notify]);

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
        user,
        authLoading,
        syncStatus,
        authError,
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
