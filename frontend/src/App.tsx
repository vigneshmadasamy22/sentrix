import React, { useEffect, useState } from 'react';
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
  const [sessionId] = useState<string>('sess-workspace-1');
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [gatewayHealthy, setGatewayHealthy] = useState<boolean>(true);
  const [pendingApprovals, setPendingApprovals] = useState<number>(0);
  const [sessionFrozen, setSessionFrozen] = useState<boolean>(false);

  useEffect(() => {
    refreshStatus();
    const timer = setInterval(refreshStatus, 8000);
    return () => clearInterval(timer);
  }, []);

  const refreshStatus = async () => {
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
  };

  const getTitle = () => {
    switch (activeTab) {
      case 'workspace':
        return 'AI Workspace';
      case 'tasks':
        return 'My Tasks';
      case 'tools':
        return 'Connected Tools';
      case 'activity':
        return 'Security Activity';
      case 'settings':
        return 'Settings & Security Lab';
      default:
        return 'AI Workspace';
    }
  };

  return (
    <div className="flex h-screen bg-[#07111F] text-[#E6F1FF] overflow-hidden font-sans antialiased">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingApprovalsCount={pendingApprovals}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          title={getTitle()}
          providerStatus={providerStatus}
          gatewayHealthy={gatewayHealthy}
          sessionFrozen={sessionFrozen}
        />

        <main className="flex-1 overflow-y-auto p-5 md:p-6 min-h-0">
          {activeTab === 'workspace' && (
            <AIWorkspace
              sessionId={sessionId}
              providerStatus={providerStatus}
              onApprovalsChanged={refreshStatus}
            />
          )}
          {activeTab === 'tasks' && <MyTasksView />}
          {activeTab === 'tools' && <ConnectedToolsView />}
          {activeTab === 'activity' && <SecurityActivityView />}
          {activeTab === 'settings' && (
            <SettingsView
              sessionId={sessionId}
              sessionFrozen={sessionFrozen}
              onSessionFrozenChange={setSessionFrozen}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
