import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Check, Flame, Plus, Snowflake, Trash2 } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { GrowingTree, SproutGlyph } from '../components/illustrations/BotanicalArt';
import { ProgressRing, SoftModal } from '../components/ui/Primitives';
import { addDays } from '../utils/helpers';
import type { HabitCategory } from '../types';
import { habits_garden } from '../assets/illustrations';

const ACCENTS = ['#d995aa', '#9d87c9', '#7aa97f', '#7ca3c7', '#c9825a', '#c4a15e'];

export function HabitsPage() {
  const {
    state,
    today,
    toggleHabitToday,
    incrementHabit,
    addHabit,
    deleteHabit,
    useStreakFreeze,
  } = usePlanner();

  const [catFilter, setCatFilter] = useState<'all' | HabitCategory>('all');
  const [projDays, setProjDays] = useState(185);
  const [addOpen, setAddOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('mind');
  const [unit, setUnit] = useState('min');
  const [target, setTarget] = useState(15);
  const [accent, setAccent] = useState(ACCENTS[2]);

  const filtered =
    catFilter === 'all' ? state.habits : state.habits.filter((h) => h.category === catFilter);

  const last7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, -(6 - i))),
    [today]
  );

  // 1-year projection metrics ("Give it a year.")
  const booksProjected = Math.floor((projDays * 15) / 300);
  const hoursMoved = Math.round(projDays * 0.5);
  const journalLines = projDays;
  const dotGrid = useMemo(() => {
    const total = 52 * 7;
    return Array.from({ length: total }, (_, idx) => {
      if (idx >= projDays) return 0;
      if ((idx + 1) % 7 === 0 && idx % 14 === 6) return 1; // earned gentle day off
      const intensity = ((idx * 17) % 10);
      if (intensity > 6) return 4;
      if (intensity > 3) return 3;
      return 2;
    });
  }, [projDays]);

  const milestones = [
    { label: 'One whole week', day: 7 },
    { label: 'Habit formed', day: 66 },
    { label: 'Centurion', day: 100 },
    { label: 'Full bloom year', day: 365 },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHabit({ name: name.trim(), category, unit: unit.trim() || 'done', targetValue: Math.max(1, target), accent });
    setName('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header
        className="soft-card relative overflow-hidden p-6 md:p-8"
        style={{ background: 'linear-gradient(120deg, color-mix(in srgb, #e2efe0 65%, var(--surface)) 0%, var(--surface) 100%)' }}
      >
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="font-hand text-[22px] text-[var(--accent)]">Botanical Rituals & Orchard</p>
            <h1 className="font-display text-[36px] leading-[1.06] text-[var(--ink)] md:text-[46px]">
              Miss a day, pick right back up.
            </h1>
            <p className="mt-2 text-[14.5px] text-[var(--ink-2)]">
              Every seven days you show up earns a saved rest day so life never breaks your garden.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="btn-lit inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-[13.5px]"
              >
                <Plus className="h-4 w-4" /> Plant new ritual
              </button>
              <button
                type="button"
                onClick={useStreakFreeze}
                disabled={state.streakFreezes <= 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3.5 py-2 text-[13px] font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-2)] disabled:opacity-50"
              >
                <Snowflake className="h-4 w-4 text-[#6ea6d4]" />
                {state.streakFreezes} rest {state.streakFreezes === 1 ? 'day' : 'days'} saved
              </button>
            </div>
          </div>
          <img
            src={habits_garden}
            alt=""
            className="art-blend art-vignette hidden h-40 w-auto object-contain md:block"
          />
        </div>
      </header>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'body', 'mind', 'life'] as const).map((cat) => {
          const active = catFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`relative cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold capitalize transition ${
                active ? 'text-[var(--ink)]' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="habit-cat-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-full border border-[var(--line)] bg-[var(--surface-solid)] shadow-sm"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Habit Cards with Progress Rings + 7-Day Dot Heatmap */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((h) => {
          const done = h.completedDates.includes(today);
          const pct = Math.min(100, Math.round((h.todayValue / Math.max(1, h.targetValue)) * 100));
          return (
            <motion.div
              key={h.id}
              layout
              whileHover={{ y: -2 }}
              className="soft-card flex flex-col justify-between gap-4 p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleHabitToday(h.id)}
                    className="cursor-pointer rounded-full bg-transparent p-0"
                    aria-label={`Toggle ${h.name}`}
                  >
                    <ProgressRing value={done ? 100 : pct} size={54} stroke={5} color={h.accent}>
                      {done ? (
                        <Check className="h-5 w-5 stroke-[2.6]" style={{ color: h.accent }} />
                      ) : (
                        <span className="tabular text-[11px] font-bold text-[var(--ink-2)]">{pct}%</span>
                      )}
                    </ProgressRing>
                  </button>
                  <div>
                    <h3 className="text-[16px] font-semibold text-[var(--ink)]">{h.name}</h3>
                    <p className="mt-0.5 flex items-center gap-2 text-[12.5px] text-[var(--ink-2)]">
                      <span className="tabular">
                        {h.todayValue} / {h.targetValue} {h.unit}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <Flame className="h-3.5 w-3.5 text-[#df7b4b]" /> {h.streak}d
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SproutGlyph progress={done ? 1 : pct / 100} color={h.accent} />
                  <button
                    type="button"
                    onClick={() => deleteHabit(h.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-[var(--ink-3)] hover:text-[#c96767]"
                    aria-label={`Delete ${h.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--line)] pt-3">
                {/* 7-day pastel heatmap */}
                <div className="flex items-center gap-1.5">
                  {last7Days.map((dk) => {
                    const hit = h.completedDates.includes(dk);
                    return (
                      <span
                        key={dk}
                        title={`${dk}: ${hit ? 'Done' : 'Rest'}`}
                        className="h-3.5 w-3.5 rounded-[5px] transition"
                        style={{ background: hit ? h.accent : 'var(--line)' }}
                      />
                    );
                  })}
                </div>
                {h.unit !== 'done' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => incrementHabit(h.id, -Math.max(1, Math.round(h.targetValue / 4)))}
                      className="cursor-pointer rounded-lg border border-[var(--line)] bg-[var(--surface-solid)] px-2 py-0.5 text-[12px] font-semibold text-[var(--ink-2)]"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => incrementHabit(h.id, Math.max(1, Math.round(h.targetValue / 4)))}
                      className="cursor-pointer rounded-lg border border-[var(--line)] bg-[var(--surface-solid)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-2)]"
                    >
                      +{Math.max(1, Math.round(h.targetValue / 4))}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Liferoom "Give it a year." Projection Section */}
      <section
        className="soft-card overflow-hidden p-6 md:p-8"
        style={{ background: 'linear-gradient(155deg, color-mix(in srgb, #dfeee3 72%, var(--surface)) 0%, var(--surface) 100%)' }}
      >
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="font-hand text-[22px] text-[#356b4d]">Perennial · Comes back every year</p>
            <h2 className="font-display text-[36px] leading-tight text-[var(--ink)] md:text-[42px]">
              Give it a year.
            </h2>
            <p className="mt-1.5 max-w-xl text-[14.5px] text-[var(--ink-2)]">
              Say it’s fifteen pages, half an hour of moving, and one line in your journal each day. Drag forward to see what small days add up to.
            </p>

            {/* Range Slider */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-[13px] font-semibold text-[var(--ink)]">
                <span className="tabular">Day {projDays} of 365</span>
                <span className="text-[#2f7d54]">
                  {Math.floor(projDays / 7)} rest {Math.floor(projDays / 7) === 1 ? 'day' : 'days'} earned
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={365}
                value={projDays}
                onChange={(e) => setProjDays(Number(e.target.value))}
                className="liferoom-range"
              />
            </div>

            {/* 52x7 Botanical Contribution Grid */}
            <div className="mt-5 overflow-x-auto pb-1">
              <div
                className="grid gap-[3px]"
                style={{ gridTemplateColumns: 'repeat(52, minmax(7px, 1fr))' }}
              >
                {dotGrid.map((lvl, i) => {
                  const bg =
                    lvl === 0
                      ? 'var(--line)'
                      : lvl === 1
                        ? '#d9eef5' // earned rest day
                        : lvl === 2
                          ? '#b7dec2'
                          : lvl === 3
                            ? '#73b98e'
                            : '#2f9463';
                  return <span key={i} className="aspect-square rounded-[2.5px] transition-colors" style={{ background: bg }} />;
                })}
              </div>
            </div>

            {/* Live Totals + Milestones */}
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-3.5">
                <p className="tabular font-serif text-[30px] leading-none text-[var(--ink)]">{booksProjected}</p>
                <p className="mt-1 text-[12px] text-[var(--ink-2)]">books finished</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-3.5">
                <p className="tabular font-serif text-[30px] leading-none text-[var(--ink)]">{hoursMoved}</p>
                <p className="mt-1 text-[12px] text-[var(--ink-2)]">hours you moved</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-3.5">
                <p className="tabular font-serif text-[30px] leading-none text-[var(--ink)]">{journalLines}</p>
                <p className="mt-1 text-[12px] text-[var(--ink-2)]">lines in your journal</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {milestones.map((m) => {
                const unlocked = projDays >= m.day;
                return (
                  <span
                    key={m.label}
                    className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                      unlocked
                        ? 'bg-[#ffe49e] text-[#3a2b1c] shadow-sm'
                        : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-3)]'
                    }`}
                  >
                    {unlocked ? '✦ ' : ''}{m.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center lg:col-span-4">
            <GrowingTree stage={projDays / 365} />
            <p className="mt-2 font-hand text-[20px] text-[var(--ink-2)]">
              Tap the blossoms anytime
            </p>
          </div>
        </div>
      </section>

      {/* Add Habit Modal */}
      <SoftModal open={addOpen} onClose={() => setAddOpen(false)} title="Plant a new ritual">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[var(--ink)]">Ritual name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Morning stretch, herbal tea, piano…"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[var(--ink)]">Area</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-2.5 py-2 text-[13.5px] text-[var(--ink)]"
              >
                <option value="body">Body</option>
                <option value="mind">Mind</option>
                <option value="life">Life</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[var(--ink)]">Goal</label>
              <input
                type="number"
                min={1}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13.5px] text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[var(--ink)]">Unit</label>
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="min / done"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13.5px] text-[var(--ink)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-semibold text-[var(--ink)]">Blossom color</label>
            <div className="flex gap-2">
              {ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccent(c)}
                  className={`h-8 w-8 cursor-pointer rounded-full border-2 transition ${
                    accent === c ? 'scale-110 border-[var(--ink)]' : 'border-transparent'
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <button type="submit" className="btn-lit w-full cursor-pointer py-2.5 text-[14px]">
            Plant in garden
          </button>
        </form>
      </SoftModal>
    </div>
  );
}
