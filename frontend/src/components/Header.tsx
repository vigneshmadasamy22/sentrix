import React from 'react';
import { Shield, Menu, User } from 'lucide-react';
import { ProviderStatus } from '../types';

interface HeaderProps {
  providerStatus: ProviderStatus | null;
  gatewayHealthy: boolean;
  sessionFrozen: boolean;
  onOpenMobileNav: () => void;
  onNavigateSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  providerStatus,
  gatewayHealthy,
  sessionFrozen,
  onOpenMobileNav,
  onNavigateSettings,
}) => {
  return (
    <header className="h-14 border-b border-[#1E1E22] bg-[#050505]/95 backdrop-blur-sm px-4 md:px-6 flex items-center justify-between shrink-0 z-20">
      {/* Left: Mobile Drawer Trigger + Shield Logo + Title */}
      <div className="flex items-center space-x-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="md:hidden p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171717] transition"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="w-8 h-8 rounded-lg bg-[#171717] border border-[#EF3340]/40 flex items-center justify-center shadow-[0_0_16px_-4px_rgba(239,51,64,0.35)] shrink-0">
          <Shield className="w-4 h-4 text-[#EF3340]" />
        </div>

        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-semibold tracking-wide text-[#F5F5F5] truncate">
            LIVE SECURITY GUARD
          </div>
          <div className="text-[11px] text-[#A1A1AA] truncate">
            Your Secure AI Assistant
          </div>
        </div>
      </div>

      {/* Right: Compact Guard Active Indicator + User Profile Icon */}
      <div className="flex items-center space-x-2.5 shrink-0">
        {sessionFrozen ? (
          <div
            className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#EF3340]/15 text-[#EF3340] border border-[#EF3340]/45"
            title="Session frozen: all tool execution halted"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF3340]" />
            <span>Session Frozen</span>
          </div>
        ) : gatewayHealthy ? (
          <div
            className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#171717] text-[#F5F5F5] border border-[#26262B]"
            title={
              providerStatus
                ? `Model: ${providerStatus.active_provider} (${providerStatus.active_model})`
                : 'Security Gateway enforcing task contracts'
            }
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF3340] shadow-[0_0_8px_#EF3340]" />
            <span>Guard Active</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#EF3340]/15 text-[#EF3340] border border-[#EF3340]/45">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF3340]" />
            <span>Gateway Offline</span>
          </div>
        )}

        <button
          type="button"
          onClick={onNavigateSettings}
          title={
            providerStatus
              ? `Operator Profile · ${providerStatus.active_provider}: ${providerStatus.active_model}`
              : 'Operator Profile & Settings'
          }
          aria-label="User profile and settings"
          className="w-8 h-8 rounded-full bg-[#171717] border border-[#26262B] hover:border-[#EF3340]/50 flex items-center justify-center text-[#A1A1AA] hover:text-[#F5F5F5] transition"
        >
          <User className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
