import React from 'react';
import {
  ShieldAlert, Activity, FileCheck, SearchCode, Scale, UserCheck,
  GitFork, Network, PlayCircle, Wrench, AlertTriangle, FileText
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
    { id: 'overview', label: 'A. Security Overview', icon: ShieldAlert },
    { id: 'activity', label: 'B. AI Tool Activity', icon: Activity },
    { id: 'contracts', label: 'C. Task Contract Center', icon: FileCheck },
    { id: 'injection', label: 'D. Prompt Injection Inspector', icon: SearchCode },
    { id: 'policies', label: 'E. Policy Engine (RBAC/ABAC)', icon: Scale },
    {
      id: 'approvals',
      label: 'F. Human Approval Center',
      icon: UserCheck,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      badgeColor: 'bg-amber-500 text-black'
    },
    { id: 'provenance', label: 'G. Provenance & Data Flow', icon: GitFork },
    { id: 'graph', label: 'H. Causal Attack Graph', icon: Network },
    { id: 'simulation', label: 'I. Threat Simulation Center', icon: PlayCircle },
    { id: 'tools', label: 'J. Tool Registry & Quarantine', icon: Wrench },
    {
      id: 'incidents',
      label: 'K. Incident Response',
      icon: AlertTriangle,
      badge: openIncidentsCount > 0 ? openIncidentsCount : undefined,
      badgeColor: 'bg-red-500 text-white'
    },
    { id: 'audit', label: 'L. Audit & Hash Chain Receipts', icon: FileText },
  ];

  return (
    <aside className="w-72 bg-[#091510] border-r border-[#183228] flex flex-col h-screen select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-[#183228]">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-lg shadow-[0_0_12px_rgba(16,185,129,0.2)]">
            🛡️
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-wider text-slate-100 flex items-center gap-1.5">
              LIVE SECURITY GUARD
            </h1>
            <p className="text-[10px] text-amber-200/70 font-mono tracking-tight uppercase">
              Intent-Aware AI Runtime
            </p>
          </div>
        </div>
        <div className="mt-3 text-[11px] text-slate-400 bg-black/40 px-2.5 py-1.5 rounded border border-[#1b382d] font-mono leading-tight">
          <span className="text-emerald-400 font-semibold">PS-CYB-02:</span> Every AI tool action must be authorized before execution.
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#10221a]'
              }`}
            >
              <div className="flex items-center space-x-2.5 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* System Status Footer */}
      <div className="p-3.5 border-t border-[#183228] bg-black/30 font-mono text-[11px] text-slate-400">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            GATEWAY ACTIVE
          </span>
          <span className="text-amber-300/80 text-[10px]">v1.2.0</span>
        </div>
        <div className="text-[10px] text-slate-500 mt-1 truncate">
          Port 8000 • Local Fallback (SQLite)
        </div>
      </div>
    </aside>
  );
};
