import React from 'react';
import {
  MessageSquare,
  ClipboardCheck,
  Wrench,
  Activity,
  Settings,
  Shield,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingApprovalsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  pendingApprovalsCount,
}) => {
  const navItems = [
    { id: 'workspace', label: 'AI Workspace', icon: MessageSquare },
    { id: 'tasks', label: 'My Tasks', icon: ClipboardCheck },
    { id: 'tools', label: 'Connected Tools', icon: Wrench },
    { id: 'activity', label: 'Security Activity', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-60 bg-[#0B1929]/95 border-r border-[rgba(0,229,255,0.12)] flex flex-col justify-between shrink-0">
      <div>
        {/* Product Brand */}
        <div className="h-16 px-5 border-b border-[rgba(0,229,255,0.12)] flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-[rgba(0,212,166,0.14)] border border-[rgba(0,212,166,0.35)] flex items-center justify-center">
            <Shield className="w-4 h-4 text-[#00D4A6]" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide text-[#E6F1FF]">
              LIVE SECURITY GUARD
            </div>
            <div className="text-[10px] font-mono text-[#8496AA]">
              AI Action Firewall
            </div>
          </div>
        </div>

        {/* Essential 5-Item Navigation */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                  isActive
                    ? 'bg-[rgba(0,212,166,0.14)] text-[#00D4A6] border border-[rgba(0,212,166,0.35)]'
                    : 'text-[#A7B8CC] hover:text-[#E6F1FF] hover:bg-[rgba(16,36,58,0.65)] border border-transparent'
                }`}
              >
                <span className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#00D4A6]' : 'text-[#8496AA]'}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'workspace' && pendingApprovalsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FFB020]/20 text-[#FFB020] border border-[#FFB020]/40">
                    {pendingApprovalsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Note */}
      <div className="p-4 border-t border-[rgba(0,229,255,0.10)] text-[11px] text-[#8496AA] space-y-1">
        <div className="text-[#E6F1FF] font-medium">Runtime Principle</div>
        <p className="leading-relaxed">
          AI proposes actions. Only gateway-authorized operations execute.
        </p>
      </div>
    </aside>
  );
};
