import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, Trash2, Check, X } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { EVENT_CATEGORY_META, MOOD_META, toDateKey } from '../utils/helpers';
import { SoftModal } from '../components/ui/Primitives';
import type { EventCategory } from '../types';
import { calendar_blossoms } from '../assets/illustrations';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export function CalendarPage() {
  const {
    state,
    today,
    addEvent,
    deleteEvent,
    placeChipInWeek,
    removeTimeBlock,
    saveWeeklyReset,
  } = usePlanner();

  const [tab, setTab] = useState<'week' | 'month' | 'reset'>('week');
  const [cursor, setCursor] = useState(() => new Date());
  const [monthDir, setMonthDir] = useState(1);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('14:00');
  const [newCat, setNewCat] = useState<EventCategory>('personal');

  // Weekly Reset local form
  const [wentWell, setWentWell] = useState(state.weeklyReset.wentWell);
  const [canWait, setCanWait] = useState(state.weeklyReset.canWait);
  const [whatsNext, setWhatsNext] = useState(state.weeklyReset.whatsNext);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Mon = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toDateKey(new Date(year, month, d)));
  }

  const placedHours = state.timeBlocks
    .filter((tb) => !tb.fixed)
    .reduce((acc, tb) => acc + tb.duration, 0);

  const shiftMonth = (delta: number) => {
    setMonthDir(delta);
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay || !newTitle.trim()) return;
    addEvent({ title: newTitle.trim(), date: selectedDay, time: newTime, category: newCat });
    setNewTitle('');
  };

  const dayEvents = selectedDay
    ? state.events.filter((ev) => ev.date === selectedDay).sort((a, b) => a.time.localeCompare(b.time))
    : [];

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <header className="soft-card relative overflow-hidden p-6 md:p-8" style={{ background: 'linear-gradient(120deg, color-mix(in srgb, #dfeef8 65%, var(--surface)) 0%, var(--surface) 100%)' }}>
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="max-w-lg">
            <p className="font-hand text-[22px] text-[var(--accent)]">Time Blocking & Rhythm</p>
            <h1 className="font-display text-[36px] leading-[1.06] text-[var(--ink)] md:text-[46px]">
              You had more time than you thought.
            </h1>
            <p className="mt-2 text-[14.5px] text-[var(--ink-2)]">
              Weeks fill up with other people’s plans. Put yours in first and see what’s left over.
            </p>
          </div>
          <img
            src={calendar_blossoms}
            alt=""
            className="art-blend art-vignette hidden h-36 w-auto object-contain md:block"
          />
        </div>

        {/* Shared-element tab pill */}
        <div className="mt-5 inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-solid)] p-1">
          {[
            { id: 'week', label: 'Time-Block Week' },
            { id: 'month', label: 'Month View' },
            { id: 'reset', label: 'Sunday Reset' },
          ].map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`relative cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                  active ? 'text-[var(--ink)]' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="cal-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <AnimatePresence mode="wait">
        {tab === 'week' && (
          <motion.div
            key="week"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            {/* Softhour iconic "Things that never make it in" sidebar */}
            <aside className="soft-card flex flex-col justify-between p-5 lg:col-span-3">
              <div>
                <h2 className="font-serif text-[24px] leading-tight text-[var(--ink)]">
                  Things that never make it in
                </h2>
                <p className="mt-1 text-[13px] text-[var(--ink-2)]">
                  Tap any chip to tuck it into an open spot in your week.
                </p>

                <div className="mt-4 space-y-2.5">
                  {state.unscheduledChips.map((chip) => {
                    const placed = state.timeBlocks.some((tb) => tb.chipId === chip.id);
                    return (
                      <motion.button
                        key={chip.id}
                        type="button"
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => placeChipInWeek(chip.id)}
                        disabled={placed}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition disabled:cursor-default disabled:opacity-45"
                        style={{ background: chip.color }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {placed && <Check className="h-3.5 w-3.5" />}
                          {chip.title}
                        </span>
                        <span className="rounded-full bg-white/22 px-2 py-0.5 text-[11.5px] tabular">
                          {chip.hours}h
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-4">
                <p className="tabular font-serif text-[32px] leading-none text-[var(--accent)]">
                  {placedHours}h
                </p>
                <p className="mt-1 text-[13px] text-[var(--ink-2)]">
                  {placedHours === 0
                    ? 'Tap a plan above to carve out room for yourself.'
                    : `${placedHours} hour${placedHours === 1 ? '' : 's'} you didn’t know you had.`}
                </p>
              </div>
            </aside>

            {/* 7-Day Time-Blocking Grid */}
            <div className="soft-card overflow-x-auto p-4 lg:col-span-9">
              <div className="min-w-[680px]">
                <div className="grid grid-cols-[54px_repeat(7,1fr)] gap-1.5 pb-2 text-center text-[12px] font-semibold text-[var(--ink-2)]">
                  <div />
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="rounded-lg bg-[var(--surface-2)] py-1.5 text-[var(--ink)]">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="relative grid grid-cols-[54px_repeat(7,1fr)] gap-1.5">
                  {/* Hour Labels */}
                  <div className="flex flex-col">
                    {HOURS.map((h) => (
                      <div key={h} className="h-[40px] pr-2 text-right text-[10.5px] tabular text-[var(--ink-3)]">
                        {h > 12 ? `${h - 12}pm` : h === 12 ? '12pm' : `${h}am`}
                      </div>
                    ))}
                  </div>

                  {/* 7 Columns */}
                  {WEEKDAYS.map((_, dayIdx) => {
                    const dayBlocks = state.timeBlocks.filter((tb) => tb.dayIndex === dayIdx);
                    return (
                      <div key={dayIdx} className="relative h-[480px] rounded-xl border border-[var(--line)] bg-[var(--surface-solid)]/60">
                        {HOURS.map((h) => (
                          <div
                            key={h}
                            className="h-[40px] border-b border-[var(--line)]/50 last:border-b-0"
                          />
                        ))}
                        {dayBlocks.map((tb) => {
                          const top = (tb.startHour - 9) * 40;
                          const height = tb.duration * 40 - 3;
                          const isShort = tb.duration <= 1;
                          return (
                            <motion.div
                              key={tb.id}
                              initial={{ scale: 0.88, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.85, opacity: 0 }}
                              className={`group absolute inset-x-1 flex overflow-hidden rounded-lg px-2 py-1.5 text-white shadow-sm ${
                                isShort ? 'flex-row items-center justify-between gap-1' : 'flex-col justify-between'
                              }`}
                              style={{
                                top,
                                height,
                                background: tb.color,
                                opacity: tb.fixed ? 0.74 : 1,
                              }}
                            >
                              <div className="flex min-w-0 items-center justify-between gap-1">
                                <span className={`${isShort ? 'truncate' : 'line-clamp-2'} text-[11px] font-semibold leading-tight`}>
                                  {tb.title}
                                </span>
                                {!tb.fixed && !isShort && (
                                  <button
                                    type="button"
                                    onClick={() => removeTimeBlock(tb.id)}
                                    aria-label={`Remove ${tb.title}`}
                                    className="cursor-pointer rounded bg-black/15 p-0.5 opacity-80 hover:opacity-100"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <span className="text-[10px] opacity-90 tabular">{tb.duration}h</span>
                                {!tb.fixed && isShort && (
                                  <button
                                    type="button"
                                    onClick={() => removeTimeBlock(tb.id)}
                                    aria-label={`Remove ${tb.title}`}
                                    className="cursor-pointer rounded bg-black/15 p-0.5 opacity-85 hover:opacity-100"
                                  >
                                    <X className="h-2.5 w-2.5" />
                                  </button>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'month' && (
          <motion.section
            key="month"
            initial={{ opacity: 0, x: monthDir * 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -monthDir * 16 }}
            className="soft-card p-5 md:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-serif text-[30px] text-[var(--ink)]">
                {cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-solid)] text-[var(--ink)] hover:bg-[var(--surface-2)]"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-solid)] text-[var(--ink)] hover:bg-[var(--surface-2)]"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 pb-2 text-center text-[12px] font-semibold text-[var(--ink-3)]">
              {WEEKDAYS.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {cells.map((dateKey, idx) => {
                if (!dateKey) return <div key={`empty-${idx}`} className="h-24 rounded-2xl bg-transparent" />;
                const isToday = dateKey === today;
                const evs = state.events.filter((e) => e.date === dateKey);
                const mood = state.moodLog[dateKey];
                return (
                  <motion.button
                    key={dateKey}
                    type="button"
                    whileHover={{ y: -2 }}
                    onClick={() => setSelectedDay(dateKey)}
                    className={`flex h-24 cursor-pointer flex-col justify-between rounded-2xl border p-2 text-left transition ${
                      isToday
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--line)] bg-[var(--surface-solid)] hover:border-[var(--line-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`tabular text-[13px] font-semibold ${isToday ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>
                        {Number(dateKey.slice(8))}
                      </span>
                      {mood && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: MOOD_META[mood].dotColor }}
                          title={`Mood: ${MOOD_META[mood].label}`}
                        />
                      )}
                    </div>
                    <div className="space-y-1 overflow-hidden">
                      {evs.slice(0, 2).map((e) => (
                        <div
                          key={e.id}
                          className="truncate rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold"
                          style={{
                            background: EVENT_CATEGORY_META[e.category].bg,
                            color: EVENT_CATEGORY_META[e.category].text,
                          }}
                        >
                          {e.title}
                        </div>
                      ))}
                      {evs.length > 2 && (
                        <p className="text-[10px] text-[var(--ink-3)]">+{evs.length - 2} more</p>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.section>
        )}

        {tab === 'reset' && (
          <motion.section
            key="reset"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="soft-card mx-auto max-w-2xl p-6 md:p-8"
          >
            <p className="font-hand text-[22px] text-[var(--accent)]">Sunday Reset · ~10 minutes</p>
            <h2 className="font-serif text-[34px] leading-tight text-[var(--ink)]">
              Close the week softly.
            </h2>
            <p className="mt-1 text-[14px] text-[var(--ink-2)]">
              A quiet pause before Monday: notice what went well, set down what can wait, and choose what matters next.
            </p>

            <div className="mt-6 space-y-5">
              {[
                { label: 'What went well this week?', val: wentWell, set: setWentWell },
                { label: 'What can gently wait?', val: canWait, set: setCanWait },
                { label: 'What feels good to focus on next?', val: whatsNext, set: setWhatsNext },
              ].map((q) => (
                <div key={q.label}>
                  <label className="mb-1.5 block font-serif text-[20px] text-[var(--ink)]">
                    {q.label}
                  </label>
                  <textarea
                    rows={3}
                    value={q.val}
                    onChange={(e) => q.set(e.target.value)}
                    className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-3.5 text-[14px] leading-relaxed text-[var(--ink)]"
                  />
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <span className="text-[12.5px] text-[var(--ink-3)]">
                {state.weeklyReset.closedDate ? `Last closed ${state.weeklyReset.closedDate}` : 'Ready whenever you are.'}
              </span>
              <button
                type="button"
                onClick={() => saveWeeklyReset({ wentWell, canWait, whatsNext })}
                className="btn-lit cursor-pointer px-6 py-2.5 text-[14px]"
              >
                Close this week
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Day Detail Modal */}
      <SoftModal
        open={Boolean(selectedDay)}
        onClose={() => setSelectedDay(null)}
        title={selectedDay ? new Date(`${selectedDay}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : ''}
        subtitle="Plans tucked into this day"
      >
        <div className="space-y-2.5">
          {dayEvents.length === 0 ? (
            <p className="rounded-xl bg-[var(--surface-2)] p-4 text-center text-[13.5px] text-[var(--ink-2)]">
              Nothing scheduled yet — wide open sky.
            </p>
          ) : (
            dayEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: EVENT_CATEGORY_META[ev.category].dot }}
                  />
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--ink)]">{ev.title}</p>
                    <p className="tabular text-[12px] text-[var(--ink-3)]">{ev.time} · {EVENT_CATEGORY_META[ev.category].label}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteEvent(ev.id)}
                  className="cursor-pointer rounded-lg p-1.5 text-[var(--ink-3)] hover:text-[#c96767]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddEvent} className="mt-5 space-y-3 border-t border-[var(--line)] pt-4">
          <p className="font-semibold text-[13px] text-[var(--ink)]">Add a plan</p>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Morning walk, dinner with friends…"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-[14px] text-[var(--ink)]"
          />
          <div className="flex gap-2">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13.5px] text-[var(--ink)]"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as EventCategory)}
              className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13.5px] text-[var(--ink)]"
            >
              {Object.entries(EVENT_CATEGORY_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <button
              type="submit"
              className="btn-lit inline-flex cursor-pointer items-center gap-1 px-4 text-[13.5px]"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </form>
      </SoftModal>
    </div>
  );
}
