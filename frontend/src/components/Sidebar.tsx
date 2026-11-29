import React from 'react';
import {
  ShieldAlert, Activity, FileCheck, SearchCode, Scale, UserCheck,
  GitFork, Network, PlayCircle, Wrench, AlertTriangle, FileText,
  Shield, Cpu
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingApprovalsCount?: number;
  openIncidentsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  pendingApprovalsCount = 0,
  openIncidentsCount = 0,
}) => {
  const navItems = [
    { id: 'overview', label: 'Security Overview', icon: ShieldAlert, code: 'SEC-A' },
    { id: 'activity', label: 'AI Tool Activity', icon: Activity, code: 'ACT-B' },
    { id: 'contracts', label: 'Task Contract Center', icon: FileCheck, code: 'CTR-C' },
    { id: 'injection', label: 'Prompt Injection Inspector', icon: SearchCode, code: 'INJ-D' },
    { id: 'policies', label: 'Policy Engine Matrix', icon: Scale, code: 'POL-E' },
    {
      id: 'approvals',
      label: 'Human Approval Center',
      icon: UserCheck,
      code: 'APR-F',
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      badgeColor: 'bg-[#FFB020]/20 text-[#FFB020] border border-[#FFB020]/40'
    },
    { id: 'provenance', label: 'Provenance & Lineage', icon: GitFork, code: 'PRV-G' },
    { id: 'graph', label: 'Causal Attack Graph', icon: Network, code: 'GRF-H' },
    { id: 'simulation', label: 'Threat Simulator', icon: PlayCircle, code: 'SIM-I' },
    { id: 'tools', label: 'Tool Registry & Quarantine', icon: Wrench, code: 'REG-J' },
    {
      id: 'incidents',
      label: 'Incident Response',
      icon: AlertTriangle,
      code: 'INC-K',
      badge: openIncidentsCount > 0 ? openIncidentsCount : undefined,
      badgeColor: 'bg-[#FF3B55]/20 text-[#FF3B55] border border-[#FF3B55]/40 animate-pulse'
    },
    { id: 'audit', label: 'Audit & Hash Chain', icon: FileText, code: 'AUD-L' },
  ];

  return (
    <aside className="w-72 bg-[rgba(11,25,41,0.85)] backdrop-blur-2xl border-r border-[rgba(0,229,255,0.18)] flex flex-col h-screen select-none z-30 shadow-[4px_0_24px_rgba(0,0,0,0.5)]">
      <div className="p-5 border-b border-[rgba(0,229,255,0.14)] bg-gradient-to-b from-[rgba(0,229,255,0.06)] to-transparent">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-[rgba(0,229,255,0.12)] border border-[rgba(0,229,255,0.40)] flex items-center justify-center text-[#00E5FF] shadow-[0_0_16px_rgba(0,229,255,0.25)]">
            <Shield className="w-5 h-5 text-[#00E5FF]" />
          </div>
          <div>
            <h1 className="text-xs font-extrabold tracking-widest text-[#E6F1FF] flex items-center gap-1.5 uppercase font-sans">
              LIVE SECURITY GUARD
            </h1>
            <p className="text-[10px] text-[#00E5FF]/80 font-mono tracking-tight uppercase">
              Runtime Security for AI
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        <div className="px-3 pb-2 text-[10px] font-mono uppercase tracking-wider text-[#8496AA]">
          Enforcement Workstation
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-[rgba(0,229,255,0.12)] text-[#00E5FF] border border-[rgba(0,229,255,0.35)] shadow-[0_0_15px_rgba(0,229,255,0.15)] font-semibold'
                  : 'text-[#A7B8CC] hover:text-[#E6F1FF] hover:bg-[rgba(0,229,255,0.06)] border border-transparent'
              }`}
            >
              <div className="flex items-center space-x-3 truncate">
                <Icon
                  className={`w-4 h-4 flex-shrink-0 transition-colors ${
                    isActive ? 'text-[#00E5FF]' : 'text-[#8496AA] group-hover:text-[#38BDF8]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                {item.badge !== undefined && (
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full font-bold ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
                <span className="text-[9px] font-mono text-[#8496AA]/60 group-hover:text-[#00E5FF]/60">
                  {item.code}
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[rgba(0,229,255,0.14)] bg-[rgba(7,17,31,0.6)]">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#8496AA]">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#00D4A6] shadow-[0_0_8px_#00D4A6] animate-ping" />
            <span className="w-2 h-2 rounded-full bg-[#00D4A6] absolute" />
            <span className="text-[#00D4A6] font-semibold pl-1.5">GATEWAY LIVE</span>
          </div>
          <span className="text-[10px] text-[#A7B8CC]/60">v1.2.0</span>
        </div>
        <div className="mt-2 text-[10px] text-[#8496AA] flex items-center justify-between">
          <span className="flex items-center gap-1">
            <Cpu className="w-3 h-3 text-[#38BDF8]" /> Fail-Closed Engine
          </span>
          <span className="text-[#00E5FF] font-mono">100% Zero-Bypass</span>
        </div>
      </div>
    </aside>
  );
};
