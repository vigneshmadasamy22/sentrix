import React, { useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AIWorkspace } from './workspace/AIWorkspace';
import { MyTasksView } from './workspace/MyTasksView';
import { ConnectedToolsView } from './workspace/ConnectedToolsView';
import { SecurityActivityView } from './workspace/SecurityActivityView';
import { EvidenceView } from './workspace/EvidenceView';
import { TracesView } from './workspace/TracesView';
import { SettingsView } from './workspace/SettingsView';
import { api } from './services/api';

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
    refreshStatus();
    const timer = setInterval(refreshStatus, 10000);
    return () => clearInterval(timer);
  }, [refreshStatus]);

  return (
    <div className="flex flex-col h-screen glassmorphism-shell text-[#F8F8FA] overflow-hidden font-sans antialiased">
      <Header
        gatewayHealthy={gatewayHealthy}
        sessionFrozen={sessionFrozen}
        voiceMuted={voiceMuted}
        notificationsCount={pendingApprovals}
        onToggleVoiceMute={() => setVoiceMuted((v) => !v)}
        onOpenNotifications={() => setActiveTab('activity')}
        onOpenMobileNav={() => setMobileNavOpen(true)}
        onNavigateSettings={() => setActiveTab('settings')}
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

        <main className="flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col">
          {activeTab === 'workspace' && (
            <AIWorkspace
              sessionId={sessionId}
              gatewayHealthy={gatewayHealthy}
              sessionFrozen={sessionFrozen}
              voiceMutedExternal={voiceMuted}
              onSyncVoiceMuted={setVoiceMuted}
              onApprovalsChanged={refreshStatus}
              onNavigateSecurity={() => setActiveTab('activity')}
              onNavigateEvidence={() => setActiveTab('evidence')}
            />
          )}

          {activeTab !== 'workspace' && (
            <div className="flex-1 overflow-y-auto pr-1">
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
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
