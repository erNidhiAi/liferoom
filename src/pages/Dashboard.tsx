import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Flame,
  Plus,
  Snowflake,
  Trash2,
  ArrowRight,
  Bookmark,
  Sparkles,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { HeroScene } from '../components/illustrations/HeroScene';
import {
  BreatheLotus,
  GrowingTree,
  LifeBalanceRings,
  MoodFace,
  SleepMoonArc,
  SproutGlyph,
  WaterGlassWidget,
} from '../components/illustrations/BotanicalArt';
import {
  MOOD_META,
  addDays,
  EVENT_CATEGORY_META,
  getLevelFromXp,
} from '../utils/helpers';
import type { MoodId } from '../types';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } },
};

export function Dashboard() {
  const {
    state,
    today,
    setActivePage,
    runQuickCapture,
    addPriority,
    togglePriority,
    deletePriority,
    pourWater,
    setSleepHours,
    setMood,
    logMeditation,
    toggleHabitToday,
    updateBook,
  } = usePlanner();

  const [captureInput, setCaptureInput] = useState('');
  const [newTask, setNewTask] = useState('');

  const habitsDone = state.habits.filter((h) => h.completedDates.includes(today)).length;
  const totalHabits = state.habits.length;
  const waterCount = state.waterIntake[today] ?? 0;
  const sleepToday = state.sleepLog[today] ?? 7.5;
  const sleepHistory = [
    state.sleepLog[addDays(today, -3)] ?? 6.5,
    state.sleepLog[addDays(today, -2)] ?? 7.5,
    state.sleepLog[addDays(today, -1)] ?? 8,
    sleepToday,
  ];
  const currentMood = state.moodLog[today] ?? 'good';
  const activeBook = state.books.find((b) => b.status === 'reading') ?? state.books[0];

  const { level, intoLevel, toNext } = getLevelFromXp(state.totalXp);

  // Calculate category life balance %
  const calcPct = (cat: 'body' | 'mind' | 'life') => {
    const list = state.habits.filter((h) => h.category === cat);
    if (!list.length) return 60;
    const sum = list.reduce((acc, h) => acc + Math.min(1, h.todayValue / Math.max(1, h.targetValue)), 0);
    return Math.round((sum / list.length) * 100);
  };

  const upcomingEvents = state.events
    .filter((e) => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .slice(0, 3);

  const handleCapture = (val = captureInput) => {
    if (!val.trim()) return;
    runQuickCapture(val);
    setCaptureInput('');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    addPriority(newTask);
    setNewTask('');
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-5">
      {/* 1. Full-width 4-state Time-of-Day Animated Landscape Hero */}
      <HeroScene />

      {/* 2. Inline Quick Capture Bar ("Get it out of your head.") */}
      <motion.div variants={item} className="soft-card p-4 md:px-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCapture();
          }}
          className="flex flex-col gap-2.5 md:flex-row md:items-center"
        >
          <span className="font-hand shrink-0 text-[22px] text-[var(--accent)]">
            What’s on your mind?
          </span>
          <input
            value={captureInput}
            onChange={(e) => setCaptureInput(e.target.value)}
            placeholder={`Try “dentist friday 3pm”, “oat latte ${state.preferences.currency}${state.preferences.currency === '₹' ? '180' : state.preferences.currency === '¥' ? '500' : '6'}”, or “drank 2 glasses of water”…`}
            className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3.5 py-2 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-3)]"
          />
          <button
            type="submit"
            className="btn-lit inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 px-4 text-[13.5px]"
          >
            File it <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[
            `coffee ${state.preferences.currency}${state.preferences.currency === '₹' ? '150' : state.preferences.currency === '¥' ? '500' : '6'}`,
            'drank 1 glass of water',
            'read 15 pages',
            'call mom sunday',
          ].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleCapture(chip)}
              className="cursor-pointer rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink-2)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              + {chip}
            </button>
          ))}
        </div>
      </motion.div>

      {/* 3. Main Bento Grid — Habits ("In bloom") + Today's Priorities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Habits Card (8 cols) */}
        <motion.section variants={item} className="soft-card p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-[28px] leading-none text-[var(--ink)]">Habits</h2>
              <p className="mt-1 text-[13px] text-[var(--ink-2)]">
                {habitsDone} of {totalHabits} done today — every seven days earns a rest day.
              </p>
            </div>
            {/* Horizontal bloom stem progress line */}
            <div className="flex items-center gap-2">
              <div className="relative flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-1.5">
                <span className="absolute left-3 right-3 top-1/2 h-[1.5px] -translate-y-1/2 bg-[var(--line-strong)]" />
                {state.habits.map((h) => {
                  const done = h.completedDates.includes(today);
                  return (
                    <motion.span
                      key={h.id}
                      animate={{ scale: done ? 1.18 : 0.88 }}
                      className="relative z-10 h-3 w-3 rounded-full border border-white/80 shadow-xs"
                      style={{
                        background: done ? h.accent : 'var(--line-strong)',
                      }}
                      title={h.name}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setActivePage('habits')}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-solid)] text-[var(--ink-2)] transition hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                aria-label="Open habits"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {state.habits.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface-solid)]/60 px-6 py-10 text-center">
              <p className="font-serif text-[22px] text-[var(--ink)]">Your garden is ready to plant</p>
              <p className="mt-1 text-[13px] text-[var(--ink-2)]">Add one small daily ritual to begin blooming.</p>
              <button
                type="button"
                onClick={() => setActivePage('habits')}
                className="btn-lit mt-4 inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-[13px]"
              >
                <Plus className="h-3.5 w-3.5" /> Plant your first ritual
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
              {state.habits.map((h) => {
                const done = h.completedDates.includes(today);
                const pct = Math.min(1, h.todayValue / Math.max(1, h.targetValue));
                return (
                  <motion.button
                    key={h.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => toggleHabitToday(h.id)}
                    className="group relative flex cursor-pointer items-center justify-between gap-1.5 overflow-hidden rounded-[18px] border p-3 text-left transition-colors"
                    style={{
                      borderColor: done ? `${h.accent}66` : 'var(--line)',
                      background: done
                        ? `color-mix(in srgb, ${h.accent} 16%, var(--surface-solid))`
                        : 'var(--surface-solid)',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-1.5">
                        <span
                          className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition"
                          style={{
                            borderColor: done ? h.accent : 'var(--line-strong)',
                            background: done ? h.accent : 'transparent',
                            color: '#ffffff',
                          }}
                        >
                          {done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <span className="text-[12.5px] font-semibold leading-snug text-[var(--ink)]">
                          {h.name}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[var(--ink-2)]">
                        <span className="tabular">
                          {h.unit === 'done'
                            ? done
                              ? 'Done'
                              : 'Not yet'
                            : `${h.todayValue}/${h.targetValue} ${h.unit}`}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] opacity-80">
                          <Flame className="h-3 w-3 text-[#d97b4c]" />
                          {h.streak}
                        </span>
                      </div>
                    </div>
                    <div className="scale-90 origin-right">
                      <SproutGlyph progress={done ? 1 : Math.max(0.2, pct)} color={h.accent} />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* Today's Priorities (4 cols) */}
        <motion.section variants={item} className="soft-card flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-serif text-[26px] leading-none text-[var(--ink)]">Today’s gentle list</h2>
              <span className="tabular text-[12px] font-semibold text-[var(--ink-3)]">
                {state.priorities.filter((p) => p.completed).length}/{state.priorities.length}
              </span>
            </div>
            <div className="space-y-2">
              {state.priorities.map((task) => (
                <motion.div
                  key={task.id}
                  layout
                  className="group flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => togglePriority(task.id)}
                    className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${
                      task.completed
                        ? 'border-[var(--good)] bg-[var(--good)] text-white'
                        : 'border-[var(--line-strong)] hover:border-[var(--accent)]'
                    }`}
                    aria-label={`Toggle ${task.title}`}
                  >
                    {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[13px] font-medium leading-snug transition ${
                        task.completed ? 'line-through text-[var(--ink-3)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.dueTime && (
                      <span className="text-[11px] text-[var(--ink-3)]">{task.dueTime}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePriority(task.id)}
                    aria-label="Delete task"
                    className="cursor-pointer rounded-md p-1 text-[var(--ink-3)] opacity-0 transition hover:text-[#c96767] group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddTask} className="mt-3 flex gap-1.5">
            <input
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add one small thing…"
              className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-2 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-3)]"
            />
            <button
              type="submit"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]"
              aria-label="Add task"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
        </motion.section>
      </div>

      {/* 4. Self-Care Trio + Orchard Row */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <motion.div variants={item}>
          <WaterGlassWidget
            current={waterCount}
            goal={state.preferences.waterGoal}
            onPour={pourWater}
          />
        </motion.div>

        <motion.div variants={item}>
          <SleepMoonArc
            hours={sleepToday}
            history={sleepHistory}
            onChange={(h) => setSleepHours(h)}
          />
        </motion.div>

        <motion.div variants={item}>
          <BreatheLotus onCompleteMinute={() => logMeditation(1)} />
        </motion.div>

        {/* Orchard Card */}
        <motion.div
          variants={item}
          className="soft-card flex h-full flex-col justify-between p-5"
          style={{
            background: 'linear-gradient(180deg, color-mix(in srgb, #e6f0e3 54%, var(--surface)) 0%, var(--surface) 100%)',
          }}
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-serif text-[24px] leading-tight text-[var(--ink)]">Orchard</h3>
              <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
                Level {level} · {toNext} XP until Forest
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-solid)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--ink)] border border-[var(--line)]">
                <Flame className="h-3 w-3 text-[#df7b4b]" /> {state.streakDays}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-solid)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--ink)] border border-[var(--line)]">
                <Snowflake className="h-3 w-3 text-[#6ea6d4]" /> {state.streakFreezes}
              </span>
            </div>
          </div>

          <div className="my-1">
            <GrowingTree stage={Math.min(1, level / 10)} />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px] font-medium text-[var(--ink-2)]">
              <span>Tap tree to shake petals</span>
              <span className="tabular">{intoLevel}/120 XP</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--line)]">
              <motion.div
                className="h-full rounded-full bg-[#6fa173]"
                animate={{ width: `${(intoLevel / 120) * 100}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
          </div>
        </motion.div>
      </div>

      {/* 5. Bottom Trio: Mood Check-in, Currently Reading, Upcoming & Life Balance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Mood Picker (4 cols) */}
        <motion.section
          variants={item}
          className="soft-card relative overflow-hidden p-5 lg:col-span-4"
        >
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-2xl transition-colors duration-500"
            style={{ background: MOOD_META[currentMood].color, opacity: 0.22 }}
          />
          <h3 className="font-serif text-[24px] leading-tight text-[var(--ink)]">
            How was your day?
          </h3>
          <p className="mt-0.5 text-[13px] text-[var(--ink-2)]">
            {MOOD_META[currentMood].prompt}
          </p>
          <div className="mt-4 flex items-center justify-between gap-1">
            {(['rough', 'low', 'okay', 'good', 'great'] as MoodId[]).map((m) => (
              <motion.button
                key={m}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setMood(m)}
                className="flex flex-col items-center gap-1 cursor-pointer bg-transparent p-1 text-[var(--ink-2)]"
              >
                <MoodFace mood={m} selected={currentMood === m} />
                <span className={`text-[11px] font-semibold ${currentMood === m ? 'text-[var(--ink)]' : 'opacity-70'}`}>
                  {MOOD_META[m].label}
                </span>
              </motion.button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setActivePage('journal')}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[var(--accent)] hover:underline"
          >
            Write a line in your diary <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </motion.section>

        {/* Currently Reading Card (3 cols) */}
        <motion.section variants={item} className="soft-card flex flex-col justify-between p-5 lg:col-span-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-serif text-[24px] leading-tight text-[var(--ink)]">Reading</h3>
              <p className="text-[12px] text-[var(--ink-2)]">Keep the book close</p>
            </div>
            <Bookmark className="h-4.5 w-4.5 text-[#c0545e]" fill="#c0545e" />
          </div>

          {activeBook ? (
            <>
              <div className="my-3 flex items-center gap-3">
                {/* Mini Book Cover with moving red silk ribbon */}
                <div
                  className="relative flex h-[92px] w-[66px] shrink-0 flex-col justify-between overflow-hidden rounded-r-md rounded-l-[2px] p-2 shadow-md"
                  style={{ background: activeBook.spineColor, color: '#fff9f2' }}
                >
                  <span className="line-clamp-3 pr-3.5 font-serif text-[10px] leading-tight">{activeBook.title}</span>
                  {/* Silk Ribbon moving down as pages increase */}
                  <motion.div
                    className="absolute right-1.5 top-0 w-2 bg-[#d64550] shadow"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 100% 85%, 50% 100%, 0 85%)' }}
                    animate={{ height: `${18 + (activeBook.currentPage / Math.max(1, activeBook.totalPages)) * 70}%` }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-[var(--ink)]">
                    {activeBook.title}
                  </p>
                  <p className="text-[12px] text-[var(--ink-2)]">{activeBook.author}</p>
                  <p className="tabular mt-1.5 text-[11.5px] font-semibold text-[var(--accent)]">
                    Page {activeBook.currentPage} of {activeBook.totalPages}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => updateBook(activeBook.id, { currentPage: Math.min(activeBook.totalPages, activeBook.currentPage + 10) })}
                  className="flex-1 cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] py-2 text-[12.5px] font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-2)]"
                >
                  +10 pages
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('bookshelf')}
                  className="cursor-pointer rounded-xl px-3 py-2 text-[12.5px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  Shelf
                </button>
              </div>
            </>
          ) : (
            <div className="my-4 flex flex-col items-start gap-3">
              <p className="text-[13px] text-[var(--ink-2)]">
                Your nightstand is open — shelve something you’d love to read.
              </p>
              <button
                type="button"
                onClick={() => setActivePage('bookshelf')}
                className="cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3.5 py-2 text-[12.5px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                + Shelve a book
              </button>
            </div>
          )}
        </motion.section>

        {/* Upcoming Plans (2.5 -> 2 cols? Let's use 3 cols) */}
        <motion.section variants={item} className="soft-card flex flex-col justify-between p-5 lg:col-span-3">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-serif text-[24px] leading-tight text-[var(--ink)]">Coming up</h3>
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <div className="space-y-2.5">
              {upcomingEvents.map((ev) => {
                const meta = EVENT_CATEGORY_META[ev.category];
                return (
                  <div
                    key={ev.id}
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-2"
                  >
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: meta.dot }} />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[var(--ink)]">{ev.title}</p>
                      <p className="tabular text-[11.5px] text-[var(--ink-3)]">
                        {ev.date === today ? 'Today' : ev.date.slice(5)} · {ev.time}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('calendar')}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[var(--accent)] hover:underline"
          >
            Open week planner <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </motion.section>

        {/* Life Balance Rings (2 cols) */}
        <motion.div variants={item} className="lg:col-span-2">
          <LifeBalanceRings
            bodyPct={calcPct('body')}
            mindPct={calcPct('mind')}
            lifePct={calcPct('life')}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}
