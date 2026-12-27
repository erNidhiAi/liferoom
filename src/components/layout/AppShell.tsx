import { useState, useEffect, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Calendar,
  Sprout,
  BookOpen,
  NotebookPen,
  Wallet,
  Image,
  Settings,
  Plus,
  ChevronsRight,
  ChevronsLeft,
  Cloud,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import type { PageId } from '../../types';
import { getLevelFromXp } from '../../utils/helpers';
import { AmbientPetals } from '../illustrations/BotanicalArt';
import { QuickCaptureModal, SoftModal } from '../ui/Primitives';

const NAV_ITEMS: Array<{ id: PageId; label: string; Icon: typeof Home }> = [
  { id: 'dashboard', label: 'Home', Icon: Home },
  { id: 'calendar', label: 'Calendar', Icon: Calendar },
  { id: 'habits', label: 'Habits', Icon: Sprout },
  { id: 'journal', label: 'Journal', Icon: NotebookPen },
  { id: 'bookshelf', label: 'Library', Icon: BookOpen },
  { id: 'finance', label: 'Money', Icon: Wallet },
  { id: 'vision', label: 'Vision', Icon: Image },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    state,
    activePage,
    setActivePage,
    setQuickCaptureOpen,
    toasts,
    firebaseEnabled,
    user,
    syncStatus,
    pendingSyncConflict,
    resolveSyncConflict,
    signInWithGoogle,
    signOutUser,
  } = usePlanner();
  const [expanded, setExpanded] = useState(false);
  const { level } = getLevelFromXp(state.totalXp);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

  return (
    <div className="relative min-h-screen w-full">
      {/* Subtle Paper Grain Texture */}
      <div className="paper-grain pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      {/* Drifting Pastel Petals in Immersive Mode */}
      <AmbientPetals
        enabled={state.preferences.showPetals && state.preferences.motionLevel === 'immersive'}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px]">
        {/* Collapsible Left Icon Rail (Desktop) */}
        <aside
          className="sticky top-0 hidden h-screen shrink-0 flex-col justify-between py-5 pl-4 pr-2 md:flex"
          style={{ width: expanded ? 206 : 76, transition: 'width 280ms cubic-bezier(0.22,1,0.36,1)' }}
        >
          <div className="flex h-full flex-col justify-between rounded-[28px] border border-[var(--line)] bg-[var(--surface-solid)]/90 px-2.5 py-4 shadow-[var(--shadow-card)] backdrop-blur-xl">
            <div className="flex flex-col gap-2">
              {/* Top Brand / Expand Toggle */}
              <div className="flex items-center justify-between px-1.5 pb-1">
                {expanded && (
                  <span className="font-serif text-[21px] leading-none text-[var(--ink)]">
                    Liferoom
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
                  className="mx-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[var(--ink-3)] transition hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                >
                  {expanded ? <ChevronsLeft className="h-4 w-4" /> : <ChevronsRight className="h-4 w-4" />}
                </button>
              </div>

              {/* Primary + Quick Capture Button */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setQuickCaptureOpen(true)}
                title="Quick capture (Get it out of your head)"
                className="mb-2 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-2 text-[13.5px] font-semibold text-[var(--accent-ink)] shadow-md transition hover:opacity-95"
              >
                <Plus className="h-4.5 w-4.5 shrink-0" />
                {expanded && <span className="truncate">Capture</span>}
              </motion.button>

              {/* Module Links */}
              <nav className="flex flex-col gap-1" aria-label="Primary navigation">
                {NAV_ITEMS.map(({ id, label, Icon }) => {
                  const active = activePage === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActivePage(id)}
                      title={label}
                      className={`relative flex h-10 w-full cursor-pointer items-center rounded-2xl px-2.5 text-[14px] font-medium transition-colors ${
                        expanded ? 'justify-start gap-3' : 'justify-center'
                      } ${active ? 'text-[var(--ink)] font-semibold' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="rail-active-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-2xl bg-[var(--accent-soft)]"
                        />
                      )}
                      <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" />
                      {expanded && <span className="relative z-10 truncate">{label}</span>}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Cloud Sync, Settings & Level Badge */}
            <div className="flex flex-col items-center gap-2 pt-2 border-t border-[var(--line)]">
              {firebaseEnabled && (
                <button
                  type="button"
                  onClick={() => (user ? setActivePage('settings') : void signInWithGoogle())}
                  title={user ? `Synced as ${user.displayName || user.email}` : 'Sign in with Google to sync'}
                  className={`relative flex h-10 w-full cursor-pointer items-center rounded-2xl px-2.5 text-[13px] font-medium transition-colors ${
                    expanded ? 'justify-start gap-2.5' : 'justify-center'
                  } text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]`}
                >
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="h-5 w-5 shrink-0 rounded-full ring-1 ring-[var(--accent)]"
                    />
                  ) : (
                    <Cloud className={`h-[18px] w-[18px] shrink-0 ${syncStatus === 'synced' ? 'text-[#5b9e76]' : ''}`} />
                  )}
                  {expanded && (
                    <span className="truncate">
                      {user ? (syncStatus === 'syncing' ? 'Syncing…' : 'Synced') : 'Sign in'}
                    </span>
                  )}
                  {syncStatus === 'synced' && !expanded && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#5b9e76] ring-2 ring-[var(--surface-solid)]" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActivePage('settings')}
                title="Settings & Rooms"
                className={`relative flex h-10 w-full cursor-pointer items-center rounded-2xl px-2.5 text-[14px] font-medium transition-colors ${
                  expanded ? 'justify-start gap-3' : 'justify-center'
                } ${activePage === 'settings' ? 'bg-[var(--accent-soft)] text-[var(--ink)]' : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)]'}`}
              >
                <Settings className="h-[18px] w-[18px] shrink-0" />
                {expanded && <span>Settings</span>}
              </button>
              <button
                type="button"
                onClick={() => setActivePage('habits')}
                title={`Orchard Level ${level}`}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] text-[12px] font-bold text-[var(--ink)] tabular transition hover:scale-105"
              >
                {level}
              </button>
            </div>
          </div>
        </aside>

        {/* Main Sanctuary Stage */}
        <main className="flex-1 px-4 pb-24 pt-4 md:px-7 md:pb-12 md:pt-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-[1180px]"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Floating Glass Pill Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-solid)]/95 px-2 py-1.5 shadow-xl backdrop-blur-xl md:hidden"
      >
        {[
          { id: 'dashboard' as PageId, Icon: Home, label: 'Home' },
          { id: 'calendar' as PageId, Icon: Calendar, label: 'Cal' },
          { id: 'habits' as PageId, Icon: Sprout, label: 'Habits' },
        ].map(({ id, Icon, label }) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActivePage(id)}
              aria-label={label}
              className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition ${
                active ? 'bg-[var(--accent-soft)] text-[var(--ink)]' : 'text-[var(--ink-2)]'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setQuickCaptureOpen(true)}
          aria-label="Quick capture"
          className="mx-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] shadow-md"
        >
          <Plus className="h-5 w-5" />
        </button>

        {[
          { id: 'journal' as PageId, Icon: NotebookPen, label: 'Journal' },
          { id: 'bookshelf' as PageId, Icon: BookOpen, label: 'Library' },
          { id: 'finance' as PageId, Icon: Wallet, label: 'Money' },
        ].map(({ id, Icon, label }) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActivePage(id)}
              aria-label={label}
              className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition ${
                active ? 'bg-[var(--accent-soft)] text-[var(--ink)]' : 'text-[var(--ink-2)]'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
            </button>
          );
        })}
      </nav>

      {/* Global Quick Capture Modal */}
      <QuickCaptureModal />

      {/* Sync Conflict Protection Modal */}
      <SoftModal
        open={pendingSyncConflict !== null}
        onClose={() => void signOutUser()}
        title="Which room should we keep?"
        subtitle="We found saved data both on this device and in your cloud backup. Choose one before anything is replaced."
        maxWidth="max-w-xl"
      >
        {pendingSyncConflict && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  label: 'This device',
                  summary: pendingSyncConflict.localSummary,
                },
                {
                  label: 'Cloud backup',
                  summary: pendingSyncConflict.remoteSummary,
                },
              ].map(({ label, summary }) => (
                <div
                  key={label}
                  className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-2)] p-4 text-[13px] text-[var(--ink-2)]"
                >
                  <p className="font-serif text-[20px] text-[var(--ink)]">{label}</p>
                  <dl className="mt-2.5 space-y-1">
                    <div className="flex justify-between">
                      <dt>Habits</dt>
                      <dd className="font-semibold text-[var(--ink)]">{summary.habits}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Tasks</dt>
                      <dd className="font-semibold text-[var(--ink)]">{summary.tasks}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Journal pages</dt>
                      <dd className="font-semibold text-[var(--ink)]">{summary.journalPages}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Books</dt>
                      <dd className="font-semibold text-[var(--ink)]">{summary.books}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Money entries</dt>
                      <dd className="font-semibold text-[var(--ink)]">{summary.transactions}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Streak</dt>
                      <dd className="font-semibold text-[var(--ink)]">{summary.streakDays} days</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="cursor-pointer rounded-full border border-[var(--line)] bg-transparent px-4 py-2 text-[13px] font-semibold text-[var(--ink-2)] transition hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              >
                Sign out instead
              </button>
              <button
                type="button"
                onClick={() => void resolveSyncConflict('local')}
                className="cursor-pointer rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-4 py-2 text-[13px] font-semibold text-[var(--ink)] transition hover:bg-[var(--accent-soft)]"
              >
                Keep this device’s data
              </button>
              <button
                type="button"
                onClick={() => void resolveSyncConflict('cloud')}
                className="cursor-pointer rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-[var(--accent-ink)] shadow-sm transition hover:brightness-95"
              >
                Use cloud backup
              </button>
            </div>
          </div>
        )}
      </SoftModal>

      {/* Gentle Floating Toasts */}
      <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-6">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="rounded-full border border-[var(--line)] bg-[var(--surface-solid)] px-4 py-2 text-[13px] font-semibold text-[var(--ink)] shadow-lg backdrop-blur-md"
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
