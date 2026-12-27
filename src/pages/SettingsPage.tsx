import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, RotateCcw, Upload, Check, Eraser, Cloud, LogIn, LogOut, ExternalLink } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SoftModal } from '../components/ui/Primitives';
import { FONT_META, THEME_META } from '../utils/helpers';
import type { FontPreset, MotionLevel, ThemeId } from '../types';

const CURRENCIES = [
  { symbol: '₹', code: 'INR', label: '₹ INR' },
  { symbol: '$', code: 'USD', label: '$ USD' },
  { symbol: '€', code: 'EUR', label: '€ EUR' },
  { symbol: '£', code: 'GBP', label: '£ GBP' },
  { symbol: '¥', code: 'JPY', label: '¥ JPY' },
  { symbol: 'A$', code: 'AUD', label: 'A$ AUD' },
  { symbol: 'C$', code: 'CAD', label: 'C$ CAD' },
];

export function SettingsPage() {
  const {
    state,
    updatePreferences,
    exportJson,
    importJson,
    startBlank,
    resetAllData,
    notify,
    firebaseEnabled,
    user,
    syncStatus,
    authError,
    signInWithGoogle,
    signOutUser,
  } = usePlanner();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmBlank, setConfirmBlank] = useState(false);

  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `liferoom-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported sanctuary backup');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importJson(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <header className="soft-card p-6 md:p-8">
        <p className="font-hand text-[22px] text-[var(--accent)]">Make it feel like your room.</p>
        <h1 className="font-display text-[36px] leading-[1.06] text-[var(--ink)] md:text-[46px]">
          Rooms, typography & rhythm.
        </h1>
        <p className="mt-1.5 text-[14.5px] text-[var(--ink-2)]">
          Five curated themes, three font pairings, cloud sync, and gentle motion controls — every change blends seamlessly.
        </p>
      </header>

      {/* Cloud Sync & Google Sign-In */}
      <section className="soft-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="h-11 w-11 rounded-2xl object-cover" />
            ) : (
              <Cloud className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 className="font-serif text-[24px] leading-tight text-[var(--ink)]">
              {!firebaseEnabled
                ? 'Running privately in this browser'
                : user
                  ? `Signed in as ${user.displayName || user.email}`
                  : 'Cloud sync across your devices'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--ink-2)]">
              {!firebaseEnabled
                ? 'No Firebase keys configured — Liferoom works offline using browser storage alone. Add VITE_FIREBASE_* values in .env.local to enable Google Sign-In and sync.'
                : user
                  ? syncStatus === 'syncing'
                    ? 'Saving your latest changes gently to the cloud…'
                    : syncStatus === 'error'
                      ? 'Could not sync right now — your local copy is safe.'
                      : 'Everything is privately synced with your Google Account.'
                  : 'Sign in with Google whenever you’d like your planner to follow you from laptop to phone.'}
            </p>
            {firebaseEnabled && authError === 'popup-fallback' && (
              <a
                href={standaloneUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent)] underline"
              >
                Open in Browser to Sign In <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {firebaseEnabled && authError && authError !== 'popup-fallback' && (
              <p className="mt-1.5 text-[12.5px] text-[#9c4242]">{authError}</p>
            )}
          </div>
        </div>

        {firebaseEnabled && (
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-4 py-2 text-[13.5px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-2)]"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="btn-lit inline-flex cursor-pointer items-center gap-1.5 px-5 py-2.5 text-[13.5px]"
              >
                <LogIn className="h-4 w-4" /> Sign in with Google
              </button>
            )}
          </div>
        )}
      </section>

      {/* 5 Curated Room Themes with 3-segment pie swatches */}
      <section className="soft-card p-6">
        <h2 className="font-serif text-[26px] text-[var(--ink)]">Choose your room</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(Object.keys(THEME_META) as ThemeId[]).map((id) => {
            const meta = THEME_META[id];
            const active = state.preferences.theme === id;
            const [s1, s2, s3] = meta.swatches;
            return (
              <motion.button
                key={id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => updatePreferences({ theme: id })}
                className={`relative flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm'
                    : 'border-[var(--line)] bg-[var(--surface-solid)] hover:border-[var(--line-strong)]'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  {/* 3-Segment Pie Swatch */}
                  <svg width="34" height="34" viewBox="0 0 36 36" className="rounded-full shadow-inner border border-black/10">
                    <circle cx="18" cy="18" r="18" fill={s1} />
                    <path d="M18 18 L18 0 A18 18 0 0 1 36 18 Z" fill={s2} />
                    <path d="M18 18 L36 18 A18 18 0 0 1 18 36 Z" fill={s3} />
                  </svg>
                  {active && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="mt-3 font-semibold text-[14.5px] text-[var(--ink)]">{meta.name}</p>
                <p className="text-[12px] text-[var(--ink-2)]">{meta.mood}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Font Presets */}
        <section className="soft-card p-6">
          <h2 className="font-serif text-[26px] text-[var(--ink)]">Typography</h2>
          <div className="mt-4 space-y-2.5">
            {(Object.keys(FONT_META) as FontPreset[]).map((fp) => {
              const active = state.preferences.fontPreset === fp;
              return (
                <button
                  key={fp}
                  type="button"
                  onClick={() => updatePreferences({ fontPreset: fp })}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border p-4 text-left transition ${
                    active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface-solid)]'
                  }`}
                >
                  <div>
                    <p className="text-[15px] font-semibold text-[var(--ink)]">{FONT_META[fp].name}</p>
                    <p className="text-[12.5px] text-[var(--ink-2)]">{FONT_META[fp].desc}</p>
                  </div>
                  {active && <Check className="h-4.5 w-4.5 text-[var(--accent)]" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Animation Controls */}
        <section className="soft-card p-6">
          <h2 className="font-serif text-[26px] text-[var(--ink)]">Animation feel</h2>
          <div className="mt-4 space-y-2.5">
            {([
              { id: 'immersive', title: 'Immersive', desc: 'Floating petals, animated sky, sparkles & spring motion.' },
              { id: 'balanced', title: 'Balanced', desc: 'Smooth page transitions & gentle micro-interactions.' },
              { id: 'gentle', title: 'Gentle (Reduced)', desc: 'Calm stillness with minimal ambient movement.' },
            ] as Array<{ id: MotionLevel; title: string; desc: string }>).map((m) => {
              const active = state.preferences.motionLevel === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updatePreferences({ motionLevel: m.id })}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border p-4 text-left transition ${
                    active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface-solid)]'
                  }`}
                >
                  <div>
                    <p className="text-[15px] font-semibold text-[var(--ink)]">{m.title}</p>
                    <p className="text-[12.5px] text-[var(--ink-2)]">{m.desc}</p>
                  </div>
                  {active && <Check className="h-4.5 w-4.5 text-[var(--accent)]" />}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Personalization & Data */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="soft-card space-y-4 p-6">
          <h2 className="font-serif text-[26px] text-[var(--ink)]">Personalization</h2>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[var(--ink)]">Your name</label>
            <input
              value={state.preferences.name}
              onChange={(e) => updatePreferences({ name: e.target.value })}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[var(--ink)]">Currency</label>
            <div className="flex flex-wrap gap-1.5">
              {CURRENCIES.map((c) => {
                const active = state.preferences.currency === c.symbol;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      updatePreferences({ currency: c.symbol });
                      notify(`Currency set to ${c.label}`);
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border-[var(--line)] bg-[var(--surface-solid)] text-[var(--ink-2)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[var(--ink)]">Water goal</label>
              <input
                type="number"
                min={1}
                value={state.preferences.waterGoal}
                onChange={(e) => updatePreferences({ waterGoal: Math.max(1, Number(e.target.value)) })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-2 text-[14px] text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[var(--ink)]">Books / yr</label>
              <input
                type="number"
                min={1}
                value={state.preferences.yearlyReadingGoal}
                onChange={(e) => updatePreferences({ yearlyReadingGoal: Math.max(1, Number(e.target.value)) })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-2 text-[14px] text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[var(--ink)]">
                Budget ({state.preferences.currency})
              </label>
              <input
                type="number"
                min={1}
                value={state.preferences.monthlyBudget}
                onChange={(e) => updatePreferences({ monthlyBudget: Math.max(1, Number(e.target.value)) })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-2 text-[14px] text-[var(--ink)]"
              />
            </div>
          </div>
        </section>

        <section className="soft-card flex flex-col justify-between p-6">
          <div>
            <h2 className="font-serif text-[26px] text-[var(--ink)]">Your sanctuary data</h2>
            <p className="mt-1 text-[13.5px] text-[var(--ink-2)]">
              Everything lives privately in your browser. Export anytime, clear the sample entries to start fresh, or restore the sample sanctuary.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-4 py-2 text-[13.5px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-2)]"
            >
              <Download className="h-4 w-4" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-solid)] px-4 py-2 text-[13.5px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-2)]"
            >
              <Upload className="h-4 w-4" /> Import JSON
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
            <button
              type="button"
              onClick={() => setConfirmBlank(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2 text-[13.5px] font-semibold text-[var(--ink)] hover:opacity-90"
            >
              <Eraser className="h-4 w-4" /> Start completely blank
            </button>
            <button
              type="button"
              onClick={resetAllData}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d99a9a]/40 bg-[#f6e2e2]/60 px-4 py-2 text-[13.5px] font-semibold text-[#8c3d3d] hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" /> Reset sample data
            </button>
          </div>
        </section>
      </div>

      {/* Confirmation Modal for Blank Start */}
      <SoftModal
        open={confirmBlank}
        onClose={() => setConfirmBlank(false)}
        title="Start with a blank page?"
        subtitle="We’ll keep your name, room theme, fonts, currency, and goals, and gently clear out all sample tasks, habits, events, entries, books, expenses, visions, and notes."
        maxWidth="max-w-md"
      >
        <div className="mt-2 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmBlank(false)}
            className="cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-2 text-[13.5px] font-semibold text-[var(--ink-2)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              startBlank();
              setConfirmBlank(false);
            }}
            className="btn-lit cursor-pointer px-5 py-2 text-[13.5px]"
          >
            Clear & start fresh
          </button>
        </div>
      </SoftModal>
    </div>
  );
}
