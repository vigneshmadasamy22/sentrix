import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AIWorkspace } from './workspace/AIWorkspace';
import { api } from './services/api';

const MyTasksView = lazy(() =>
  import('./workspace/MyTasksView').then((m) => ({ default: m.MyTasksView }))
);
const ConnectedToolsView = lazy(() =>
  import('./workspace/ConnectedToolsView').then((m) => ({ default: m.ConnectedToolsView }))
);
const SecurityActivityView = lazy(() =>
  import('./workspace/SecurityActivityView').then((m) => ({ default: m.SecurityActivityView }))
);
const EvidenceView = lazy(() =>
  import('./workspace/EvidenceView').then((m) => ({ default: m.EvidenceView }))
);
const TracesView = lazy(() =>
  import('./workspace/TracesView').then((m) => ({ default: m.TracesView }))
);
const SettingsView = lazy(() =>
  import('./workspace/SettingsView').then((m) => ({ default: m.SettingsView }))
);

export function App() {
  const [activeTab, setActiveTab] = useState<string>('workspace');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  const [sessionId] = useState<string>('sess-workspace-1');
  const [gatewayHealthy, setGatewayHealthy] = useState<boolean>(true);
  const [pendingApprovals, setPendingApprovals] = useState<number>(0);
  const [sessionFrozen, setSessionFrozen] = useState<boolean>(false);
  const [voiceMuted, setVoiceMuted] = useState<boolean>(false);

  const refreshStatus = useCallback(async () => {
    try {
      const [health, apprs] = await Promise.all([
        api.getHealth(),
        api.getApprovals(),
      ]);
      setGatewayHealthy(health.status === 'healthy');
      setPendingApprovals(apprs.filter((a) => a.status === 'PENDING').length);
    } catch {
      setGatewayHealthy(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/operator-session', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    const runRefresh = async () => {
      try {
        const [health, apprs] = await Promise.all([
          api.getHealth(),
          api.getApprovals(),
        ]);
        if (!active) return;
        setGatewayHealthy(health.status === 'healthy');
        setPendingApprovals(apprs.filter((a) => a.status === 'PENDING').length);
      } catch {
        if (active) setGatewayHealthy(false);
      }
    };
    void runRefresh();
    const timer = setInterval(() => {
      void runRefresh();
    }, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleToggleVoiceMute = useCallback(() => setVoiceMuted((v) => !v), []);
  const handleOpenNotifications = useCallback(() => setActiveTab('activity'), []);
  const handleOpenMobileNav = useCallback(() => setMobileNavOpen(true), []);
  const handleNavigateSettings = useCallback(() => setActiveTab('settings'), []);
  const handleNavigateEvidence = useCallback(() => setActiveTab('evidence'), []);

  return (
    <div className="flex flex-col h-screen glassmorphism-shell text-[#F8F8FA] overflow-hidden font-sans antialiased">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#9F0E22] focus:border focus:border-[#FF304C] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      <Header
        gatewayHealthy={gatewayHealthy}
        sessionFrozen={sessionFrozen}
        voiceMuted={voiceMuted}
        notificationsCount={pendingApprovals}
        onToggleVoiceMute={handleToggleVoiceMute}
        onOpenNotifications={handleOpenNotifications}
        onOpenMobileNav={handleOpenMobileNav}
        onNavigateSettings={handleNavigateSettings}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden px-3 sm:px-4 xl:px-5 pb-3.5 sm:pb-4 gap-3.5 xl:gap-4">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileNavOpen}
          setMobileOpen={setMobileNavOpen}
          pendingApprovalsCount={pendingApprovals}
        />

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col focus:outline-none">
          {activeTab === 'workspace' && (
            <AIWorkspace
              sessionId={sessionId}
              gatewayHealthy={gatewayHealthy}
              sessionFrozen={sessionFrozen}
              voiceMutedExternal={voiceMuted}
              onSyncVoiceMuted={setVoiceMuted}
              onApprovalsChanged={refreshStatus}
              onNavigateSecurity={handleOpenNotifications}
              onNavigateEvidence={handleNavigateEvidence}
            />
          )}

          {activeTab !== 'workspace' && (
            <div className="flex-1 overflow-y-auto pr-1">
              <Suspense
                fallback={
                  <div
                    role="status"
                    aria-live="polite"
                    className="glass-panel rounded-[26px] p-8 text-center text-xs text-[#A7A7B5]"
                  >
                    Loading view...
                  </div>
                }
              >
                {activeTab === 'tasks' && <MyTasksView />}
                {activeTab === 'tools' && <ConnectedToolsView />}
                {activeTab === 'activity' && <SecurityActivityView />}
                {activeTab === 'evidence' && <EvidenceView />}
                {activeTab === 'traces' && <TracesView />}
                {activeTab === 'settings' && (
                  <SettingsView
                    sessionId={sessionId}
                    sessionFrozen={sessionFrozen}
                    onSessionFrozenChange={setSessionFrozen}
                  />
                )}
              </Suspense>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
