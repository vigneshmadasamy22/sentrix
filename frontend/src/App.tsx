import React, { useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AIWorkspace } from './workspace/AIWorkspace';
import { MyTasksView } from './workspace/MyTasksView';
import { ConnectedToolsView } from './workspace/ConnectedToolsView';
import { SecurityActivityView } from './workspace/SecurityActivityView';
import { SettingsView } from './workspace/SettingsView';
import { api } from './services/api';
import { ProviderStatus } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('workspace');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  const [sessionId] = useState<string>('sess-workspace-1');
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [gatewayHealthy, setGatewayHealthy] = useState<boolean>(true);
  const [pendingApprovals, setPendingApprovals] = useState<number>(0);
  const [sessionFrozen, setSessionFrozen] = useState<boolean>(false);

  const refreshStatus = useCallback(async () => {
    try {
      const [health, prov, apprs] = await Promise.all([
        api.getHealth(),
        api.getProviderStatus(),
        api.getApprovals(),
      ]);
      setGatewayHealthy(health.status === 'healthy');
      setProviderStatus(prov);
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
    <div className="flex flex-col h-screen crimson-ambient-shell text-[#F5F5F5] overflow-hidden font-sans antialiased">
      <Header
        providerStatus={providerStatus}
        gatewayHealthy={gatewayHealthy}
        sessionFrozen={sessionFrozen}
        onOpenMobileNav={() => setMobileNavOpen(true)}
        onNavigateSettings={() => setActiveTab('settings')}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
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
              providerStatus={providerStatus}
              onApprovalsChanged={refreshStatus}
            />
          )}

          {activeTab !== 'workspace' && (
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              {activeTab === 'tools' && <ConnectedToolsView />}
              {activeTab === 'tasks' && <MyTasksView />}
              {activeTab === 'activity' && <SecurityActivityView />}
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
