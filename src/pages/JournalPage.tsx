import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Plus, Search, Trash2, Sparkles, Lock } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { MoodFace } from '../components/illustrations/BotanicalArt';
import { EmptyState } from '../components/ui/Primitives';
import { MOOD_META, addDays, formatShortDate } from '../utils/helpers';
import type { JournalEntry, MoodId, PaperStyle } from '../types';
import { journal_vignette } from '../assets/illustrations';

const PROMPTS = [
  'One quiet moment worth keeping from today…',
  'What gave me energy without draining me?',
  'Something I noticed outside my window today.',
  'A kind sentence I would offer myself right now.',
];

const STAMP_EMOJI: Record<JournalEntry['stamp'], string> = {
  lavender: '🪻',
  rose: '🌸',
  daisy: '🌼',
  moon: '🌙',
  butterfly: '🦋',
  leaf: '🌿',
};

export function JournalPage() {
  const {
    state,
    today,
    setMood,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    updateThreeGoodThings,
  } = usePlanner();

  const [selectedId, setSelectedId] = useState<string>(state.journalEntries[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [promptIdx, setPromptIdx] = useState(0);

  const currentMood = state.moodLog[today] ?? 'good';
  const goodThings = state.threeGoodThings[today] ?? ['', '', ''];

  const filtered = state.journalEntries.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.content.toLowerCase().includes(search.toLowerCase())
  );
  const active =
    state.journalEntries.find((e) => e.id === selectedId) ?? state.journalEntries[0];

  const handleNewEntry = () => {
    const newEntry: Omit<JournalEntry, 'id'> = {
      date: today,
      title: 'A quiet page',
      content: '',
      mood: currentMood,
      paperStyle: 'lined',
      favorite: false,
      tags: ['daily'],
      stamp: 'lavender',
    };
    addJournalEntry(newEntry);
    window.setTimeout(() => {
      // select latest created on next render automatically by falling back to [0]
      setSelectedId('');
    }, 30);
  };

  // Build 30-day mood dot matrix
  const monthDots = Array.from({ length: 30 }, (_, i) => {
    const dateKey = addDays(today, -(29 - i));
    return { dateKey, mood: state.moodLog[dateKey] };
  });

  const paperClass =
    active?.paperStyle === 'lined'
      ? 'paper-lined'
      : active?.paperStyle === 'dotted'
        ? 'paper-dotted'
        : '';

  return (
    <div className="space-y-6">
      {/* Header + 5-Face Mood Picker with Warm Ambient Glow */}
      <header className="soft-card relative overflow-hidden p-6 md:p-8">
        <div
          className="pointer-events-none absolute right-0 top-0 h-56 w-56 rounded-full blur-3xl transition-colors duration-700"
          style={{ background: MOOD_META[currentMood].color, opacity: 0.25 }}
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <p className="font-hand text-[22px] text-[var(--accent)]">Nobody asked how your day was.</p>
            <h1 className="font-display text-[36px] leading-[1.06] text-[var(--ink)] md:text-[44px]">
              Pick a face, and write a line.
            </h1>
            <p className="mt-1.5 text-[14.5px] text-[var(--ink-2)]">
              {MOOD_META[currentMood].prompt}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {(['rough', 'low', 'okay', 'good', 'great'] as MoodId[]).map((m) => (
                <motion.button
                  key={m}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.93 }}
                  onClick={() => setMood(m)}
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl px-2.5 py-2 transition ${
                    currentMood === m ? 'bg-[var(--surface-solid)] shadow-sm border border-[var(--line)]' : 'bg-transparent text-[var(--ink-2)]'
                  }`}
                >
                  <MoodFace mood={m} selected={currentMood === m} />
                  <span className="text-[11.5px] font-semibold">{MOOD_META[m].label}</span>
                </motion.button>
              ))}
            </div>
          </div>

          <img
            src={journal_vignette}
            alt=""
            className="art-blend art-vignette hidden h-36 w-auto object-contain lg:block"
          />
        </div>
      </header>

      {/* Diary Spread */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Entry List (3 cols) */}
        <aside className="soft-card flex flex-col p-4 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-[22px] text-[var(--ink)]">Pages</h2>
            <button
              type="button"
              onClick={handleNewEntry}
              className="btn-lit inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 text-[12.5px]"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>
          </div>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-3)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories…"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] py-2 pl-8 pr-3 text-[13px] text-[var(--ink)]"
            />
          </div>
          <div className="space-y-2 overflow-y-auto max-h-[420px]">
            {filtered.map((entry) => {
              const isSelected = active?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`w-full cursor-pointer rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--line)] bg-[var(--surface-solid)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--ink-3)]">
                      {formatShortDate(entry.date)}
                    </span>
                    <span className="text-[13px]">{STAMP_EMOJI[entry.stamp]}</span>
                  </div>
                  <p className="mt-1 truncate font-serif text-[19px] leading-tight text-[var(--ink)]">
                    {entry.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[12px] text-[var(--ink-2)]">
                    {entry.content || 'One line is plenty…'}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Open Cream Diary Sheet (6 cols) */}
        <motion.section
          key={active?.id}
          initial={{ opacity: 0, rotateY: -6 }}
          animate={{ opacity: 1, rotateY: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="soft-card relative p-6 md:p-7 lg:col-span-6"
          style={{ background: 'var(--cream-paper)' }}
        >
          {!active ? (
            <EmptyState
              title="A fresh cream page"
              message="Start your diary with one honest line — nothing fancy required."
              action={
                <button
                  type="button"
                  onClick={handleNewEntry}
                  className="btn-lit inline-flex cursor-pointer items-center gap-1.5 px-5 py-2 text-[13.5px]"
                >
                  <Plus className="h-4 w-4" /> Write your first page
                </button>
              }
            />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
                <div className="flex items-center gap-1.5">
                  {(['lined', 'dotted', 'blank'] as PaperStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => updateJournalEntry(active.id, { paperStyle: style })}
                      className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-semibold capitalize transition ${
                        active.paperStyle === style
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'bg-[var(--surface-2)] text-[var(--ink-2)]'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateJournalEntry(active.id, { favorite: !active.favorite })}
                    aria-label="Favorite entry"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)]"
                  >
                    <Heart
                      className={`h-4 w-4 ${active.favorite ? 'fill-[#d97894] text-[#d97894]' : 'text-[var(--ink-3)]'}`}
                    />
                  </button>
                  {state.journalEntries.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteJournalEntry(active.id)}
                      aria-label="Delete entry"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-3)] hover:text-[#c96767]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mb-2 flex items-center justify-between">
                <span className="font-hand text-[20px] text-[var(--ink-2)]">
                  Dear diary · {formatShortDate(active.date)}
                </span>
                <div className="flex items-center gap-1">
                  {(['lavender', 'rose', 'daisy', 'moon', 'butterfly', 'leaf'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateJournalEntry(active.id, { stamp: s })}
                      className={`cursor-pointer rounded-full px-1 text-[14px] transition ${
                        active.stamp === s ? 'scale-125 bg-[var(--accent-soft)]' : 'opacity-45 hover:opacity-100'
                      }`}
                    >
                      {STAMP_EMOJI[s]}
                    </button>
                  ))}
                </div>
              </div>

              <input
                value={active.title}
                onChange={(e) => updateJournalEntry(active.id, { title: e.target.value })}
                className="mb-2 w-full bg-transparent font-serif text-[32px] leading-tight text-[var(--ink)] outline-none"
                placeholder="Give this page a gentle title…"
              />

              <button
                type="button"
                onClick={() => setPromptIdx((i) => (i + 1) % PROMPTS.length)}
                className="mb-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3 py-1 text-[12px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
              >
                <Sparkles className="h-3 w-3 text-[var(--accent)]" /> {PROMPTS[promptIdx]}
              </button>

              <textarea
                value={active.content}
                onChange={(e) => updateJournalEntry(active.id, { content: e.target.value })}
                placeholder="One line is plenty."
                className={`min-h-[290px] w-full resize-none bg-transparent text-[15px] leading-[32px] text-[var(--ink)] outline-none ${paperClass}`}
              />

              <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3 text-[11.5px] text-[var(--ink-3)]">
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3" /> Just for you — saved only in your browser.
                </span>
                <span className="tabular">
                  {active.content.trim() ? active.content.trim().split(/\s+/).length : 0} words
                </span>
              </div>
            </>
          )}
        </motion.section>

        {/* Right Side: Three Good Things + Your Month 10x3 Mood Dot Grid (3 cols) */}
        <aside className="space-y-5 lg:col-span-3">
          <div className="soft-card p-5">
            <h3 className="font-serif text-[23px] leading-tight text-[var(--ink)]">
              Three good things
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--ink-2)]">Small warm moments from today</p>
            <div className="mt-3.5 space-y-2.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#e3b155]" />
                  <textarea
                    rows={2}
                    value={goodThings[idx] ?? ''}
                    onChange={(e) => {
                      const next = [...goodThings];
                      next[idx] = e.target.value;
                      updateThreeGoodThings(next);
                    }}
                    placeholder={`Good thing #${idx + 1}…`}
                    className="w-full resize-none border-b border-[var(--line)] bg-transparent pb-1 text-[13px] leading-snug text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="soft-card p-5">
            <h3 className="font-serif text-[23px] leading-tight text-[var(--ink)]">Your month</h3>
            <p className="mt-0.5 text-[12px] text-[var(--ink-2)]">Thirty days of gentle check-ins</p>
            <div className="mt-4 grid grid-cols-10 gap-2">
              {monthDots.map(({ dateKey, mood }) => {
                const isToday = dateKey === today;
                return (
                  <span
                    key={dateKey}
                    title={`${dateKey}: ${mood ? MOOD_META[mood].label : 'Unlogged'}`}
                    className={`h-4 w-4 rounded-full transition ${
                      isToday ? 'ring-2 ring-[var(--accent)] ring-offset-1' : ''
                    }`}
                    style={{
                      background: mood ? MOOD_META[mood].dotColor : 'var(--line)',
                    }}
                  />
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-[var(--ink-2)]">
              {(['rough', 'low', 'okay', 'good', 'great'] as MoodId[]).map((m) => (
                <span key={m} className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ background: MOOD_META[m].dotColor }} />
                  {MOOD_META[m].label}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
