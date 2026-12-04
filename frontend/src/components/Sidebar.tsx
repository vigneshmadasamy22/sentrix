import React from 'react';
import {
  MessageSquare,
  Wrench,
  ClipboardList,
  Activity,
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

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  pendingApprovalsCount,
}) => {
  const navItems = [
    { id: 'workspace', label: 'AI Workspace', icon: MessageSquare },
    { id: 'tasks', label: 'My Tasks', icon: ClipboardList },
    { id: 'tools', label: 'Connected Tools', icon: Wrench },
    { id: 'activity', label: 'Security Activity', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  const renderLinks = (isCollapsed: boolean) => (
    <nav className="p-2.5 space-y-1.5">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            title={isCollapsed ? item.label : undefined}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
            } py-2.5 rounded-xl text-xs font-medium transition ${
              isActive
                ? 'bg-gradient-to-r from-[#260B0F] to-[#13080A] text-[#F5F5F5] border border-[#EF3340]/60 shadow-[0_0_20px_-6px_rgba(239,51,64,0.45)]'
                : 'text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#121214]/80 border border-transparent'
            }`}
          >
            <span className={`flex items-center ${isCollapsed ? '' : 'space-x-3'}`}>
              <Icon
                strokeWidth={1.75}
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#EF3340]' : 'text-[#A1A1AA]'}`}
              />
              {!isCollapsed && <span>{item.label}</span>}
            </span>

            {!isCollapsed && item.id === 'workspace' && pendingApprovalsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#EF3340]/20 text-[#EF3340] border border-[#EF3340]/45">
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
      {/* Desktop Slim Left Navigation matching reference */}
      <aside
        className={`hidden md:flex flex-col justify-between bg-transparent border-r border-[#181416] shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-48'
        }`}
      >
        <div className="pt-3">{renderLinks(collapsed)}</div>

        <div className="p-2.5 flex justify-center">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
            className="w-full flex items-center justify-center py-2 rounded-xl text-[#71717A] hover:text-[#F5F5F5] hover:bg-[#141416]/70 transition"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <span className="flex items-center space-x-2 text-[11px]">
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse</span>
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-60 bg-[#0A0A0B] border-r border-[#241618] flex flex-col justify-between h-full">
            <div>
              <div className="h-14 px-4 border-b border-[#1E1E22] flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-[#F5F5F5]">
                  LIVE SECURITY GUARD
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderLinks(false)}
            </div>
            <div className="p-4 border-t border-[#1E1E22] text-[11px] text-[#71717A]">
              Task-scoped AI operations enforced by Security Gateway.
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
