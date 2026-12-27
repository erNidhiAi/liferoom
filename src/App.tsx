import { MotionConfig } from 'framer-motion';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { CalendarPage } from './pages/CalendarPage';
import { HabitsPage } from './pages/HabitsPage';
import { JournalPage } from './pages/JournalPage';
import { BookshelfPage } from './pages/BookshelfPage';
import { FinancePage } from './pages/FinancePage';
import { VisionPage } from './pages/VisionPage';
import { SettingsPage } from './pages/SettingsPage';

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
          <ActiveView />
        </AppShell>
      </PlannerProvider>
    </MotionConfig>
  );
}
