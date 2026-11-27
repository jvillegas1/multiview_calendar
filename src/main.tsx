import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { RefreshProvider, useRefresh } from './lib/refresh';
import { ScheduleView } from './components/ScheduleView';
import './globals.css';

function AppContent() {
  const { loading, error, refresh } = useRefresh();

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading) {
    return (
      <div className="empty-state" style={{ minHeight: '50vh' }}>
        <span className="text-muted">Loading schedule...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state" style={{ minHeight: '50vh' }}>
        <h2 className="font-semibold mb-2">Failed to load</h2>
        <p className="text-muted text-sm mb-4">{error}</p>
        <button onClick={refresh} className="btn btn-primary btn-sm">Retry</button>
      </div>
    );
  }

  return <ScheduleView />;
}

function App() {
  return (
    <>
      <header className="main-header">
        <span className="logo-text">Multiview Calendar</span>
        <div className="flex items-center gap-3">
          <span className="status-dot ready" />
          <span className="text-sm text-secondary">R&C -WB</span>
        </div>
      </header>
      <main>
        <AppContent />
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RefreshProvider>
      <App />
    </RefreshProvider>
  </StrictMode>
);
