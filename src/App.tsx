import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';

const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const HabitsPage = lazy(() =>
  import('./pages/HabitsPage').then((m) => ({ default: m.HabitsPage }))
);
const JournalPage = lazy(() =>
  import('./pages/JournalPage').then((m) => ({ default: m.JournalPage }))
);
const BookshelfPage = lazy(() =>
  import('./pages/BookshelfPage').then((m) => ({ default: m.BookshelfPage }))
);
const FinancePage = lazy(() =>
  import('./pages/FinancePage').then((m) => ({ default: m.FinancePage }))
);
const VisionPage = lazy(() =>
  import('./pages/VisionPage').then((m) => ({ default: m.VisionPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function PageFallback() {
  return (
    <div
      className="flex min-h-[45vh] items-center justify-center rounded-[28px] border border-[var(--line)] bg-[var(--surface)]/70 p-8"
      role="status"
      aria-live="polite"
    >
      <p className="font-serif text-[22px] text-[var(--ink-2)]">Opening page…</p>
    </div>
  );
}

function ActiveView() {
  const { activePage } = usePlanner();
  switch (activePage) {
    case 'dashboard':
      return <Dashboard />;
    case 'calendar':
      return <CalendarPage />;
    case 'habits':
      return <HabitsPage />;
    case 'journal':
      return <JournalPage />;
    case 'bookshelf':
      return <BookshelfPage />;
    case 'finance':
      return <FinancePage />;
    case 'vision':
      return <VisionPage />;
    case 'settings':
      return <SettingsPage />;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <PlannerProvider>
        <AppShell>
          <Suspense fallback={<PageFallback />}>
            <ActiveView />
          </Suspense>
        </AppShell>
      </PlannerProvider>
    </MotionConfig>
  );
}
