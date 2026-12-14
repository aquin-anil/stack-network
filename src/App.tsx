import { Suspense, lazy, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { PageSkeleton } from './components/ui/Primitives';
import { NetworkProvider, useNetwork } from './context/NetworkContext';
import { HomePage } from './pages/HomePage';
import { sanitizeNavPath } from './utils/networkLogic';

const GameModesPage = lazy(() =>
  import('./pages/GameModesPage').then((m) => ({ default: m.GameModesPage })),
);
const ServerInfoPage = lazy(() =>
  import('./pages/ServerInfoPage').then((m) => ({ default: m.ServerInfoPage })),
);
const LeaderboardsPage = lazy(() =>
  import('./pages/LeaderboardsPage').then((m) => ({ default: m.LeaderboardsPage })),
);
const CommunityPage = lazy(() =>
  import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage })),
);
const PlayerDashboardPage = lazy(() =>
  import('./pages/PlayerDashboardPage').then((m) => ({ default: m.PlayerDashboardPage })),
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })),
);

function AppShell() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    sanitizeNavPath(window.location.pathname || '/'),
  );
  const { toastMessage, previewSettings, setPreviewSettings } = useNetwork();

  useEffect(() => {
    const onPopState = () =>
      setCurrentPath(sanitizeNavPath(window.location.pathname || '/'));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (rawPath: string) => {
    const safePath = sanitizeNavPath(rawPath);
    if (safePath !== currentPath) {
      window.history.pushState({}, '', safePath);
      setCurrentPath(safePath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderRoute = () => {
    if (currentPath === '/' || currentPath === '') {
      return <HomePage onNavigate={navigate} />;
    }
    if (currentPath === '/modes') {
      return <GameModesPage onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/modes/')) {
      const slug = currentPath.slice('/modes/'.length).split('/')[0];
      return <GameModesPage selectedSlug={slug} onNavigate={navigate} />;
    }
    if (currentPath === '/server-info') {
      return <ServerInfoPage onNavigate={navigate} />;
    }
    if (currentPath === '/leaderboards') {
      return <LeaderboardsPage onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/players/')) {
      const username = currentPath.slice('/players/'.length).split('/')[0];
      return <LeaderboardsPage selectedUsername={username} onNavigate={navigate} />;
    }
    if (currentPath === '/community') {
      return <CommunityPage onNavigate={navigate} />;
    }
    if (currentPath === '/dashboard') {
      return <PlayerDashboardPage onNavigate={navigate} />;
    }
    if (currentPath === '/admin') {
      return <AdminPage onNavigate={navigate} />;
    }
    return <HomePage onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sc-bg)] text-[#F8FAFC]">
      {previewSettings && currentPath !== '/admin' && (
        <div
          style={{ backgroundColor: 'var(--sc-primary)' }}
          className="px-4 py-2 text-center text-xs font-semibold text-white flex flex-wrap items-center justify-center gap-4"
        >
          <span>Previewing Visual Website Editor Draft</span>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="underline cursor-pointer"
          >
            Return to Editor
          </button>
          <button
            type="button"
            onClick={() => setPreviewSettings(null)}
            className="underline cursor-pointer"
          >
            Exit Preview
          </button>
        </div>
      )}

      <Navbar currentPath={currentPath} onNavigate={navigate} />
      <div className="flex-1">
        <Suspense fallback={<PageSkeleton />}>{renderRoute()}</Suspense>
      </div>
      {currentPath !== '/admin' && <Footer onNavigate={navigate} />}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-md border border-white/15 bg-[var(--sc-secondary)] px-4 py-3 text-xs font-medium text-[#F8FAFC] shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NetworkProvider>
        <AppShell />
      </NetworkProvider>
    </ErrorBoundary>
  );
}
