import React, { memo, useEffect } from 'react';
import {
  MessageSquare,
  ClipboardList,
  Wrench,
  ShieldAlert,
  FileCheck2,
  GitBranch,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  pendingApprovalsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = memo(({
  activeTab,
  setActiveTab,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  pendingApprovalsCount,
}) => {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, setMobileOpen]);

  const navItems = [
    { id: 'workspace', label: 'Chat', icon: MessageSquare },
    { id: 'tasks', label: 'Tasks', icon: ClipboardList },
    { id: 'tools', label: 'Tools', icon: Wrench },
    { id: 'activity', label: 'Security', icon: ShieldAlert },
    { id: 'evidence', label: 'Evidence', icon: FileCheck2 },
    { id: 'traces', label: 'Traces', icon: GitBranch },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  const renderLinks = (isCollapsed: boolean) => (
    <nav aria-label="Workspace navigation" className="p-2.5 space-y-1.5">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={item.label}
            title={isCollapsed ? item.label : undefined}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
            } py-2.5 rounded-2xl text-xs font-medium transition ${
              isActive
                ? 'bg-[rgba(255,48,76,0.14)] text-[#F8F8FA] border border-[#FF304C]/75 shadow-[0_0_20px_-6px_rgba(255,48,76,0.55)]'
                : 'text-[#A7A7B5] hover:text-[#F8F8FA] hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            <span className={`flex items-center ${isCollapsed ? '' : 'space-x-3'}`}>
              <Icon
                strokeWidth={1.75}
                aria-hidden="true"
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FF304C]' : 'text-[#A7A7B5]'}`}
              />
              {!isCollapsed && <span>{item.label}</span>}
            </span>

            {!isCollapsed && item.id === 'workspace' && pendingApprovalsCount > 0 && (
              <span
                aria-label={`${pendingApprovalsCount} pending approvals`}
                className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#FF304C]/20 text-[#FF8C9A] border border-[#FF304C]/50"
              >
                {pendingApprovalsCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Tall Frosted Glass Sidebar (10-11% proportional rail) */}
      <aside
        aria-label="Primary sidebar"
        className={`hidden md:flex flex-col justify-between glass-panel rounded-[26px] shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-44 xl:w-[184px]'
        }`}
      >
        <div className="pt-2">{renderLinks(collapsed)}</div>

        <div className="p-2.5 border-t border-white/[0.06] flex justify-center">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-full flex items-center justify-center py-2 rounded-xl text-[#A7A7B5] hover:text-[#F8F8FA] hover:bg-white/[0.04] transition"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <span className="flex items-center space-x-2 text-[11px]">
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                <span>Collapse</span>
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Frosted Glass Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 md:hidden flex"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-60 glass-panel rounded-r-[26px] flex flex-col justify-between h-full">
            <div>
              <div className="h-14 px-4 border-b border-white/[0.08] flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-[#F8F8FA]">
                  NAVIGATION
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-[#A7A7B5] hover:text-[#F8F8FA]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {renderLinks(false)}
            </div>
            <div className="p-4 border-t border-white/[0.06] text-[11px] text-[#A7A7B5]">
              Independent runtime authorization active.
            </div>
          </aside>
        </div>
      )}
    </>
  );
});
