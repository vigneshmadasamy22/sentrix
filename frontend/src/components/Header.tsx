import React from 'react';
import { Shield, Menu, User, Box } from 'lucide-react';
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
    <header className="h-14 border-b border-[#1A1617] bg-[#060607]/90 backdrop-blur-sm px-4 md:px-6 flex items-center justify-between shrink-0 z-20">
      {/* Left: Mobile Menu + Glowing Red Shield Logo + Brand Title */}
      <div className="flex items-center space-x-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="md:hidden p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171717] transition"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2A0B10] to-[#120709] border border-[#EF3340]/55 flex items-center justify-center shadow-[0_0_20px_-4px_rgba(239,51,64,0.45)] shrink-0">
          <Shield className="w-4 h-4 text-[#EF3340]" />
        </div>

        <div className="min-w-0 pr-3 border-r border-[#241618] hidden sm:block">
          <div className="text-sm font-bold tracking-wide text-[#F5F5F5] truncate leading-tight">
            LIVE SECURITY GUARD
          </div>
          <div className="text-[11px] text-[#A1A1AA] truncate leading-tight">
            Your Secure AI Assistant
          </div>
        </div>
        <div className="sm:hidden min-w-0">
          <div className="text-xs font-bold tracking-wide text-[#F5F5F5] truncate">
            LIVE SECURITY GUARD
          </div>
        </div>
      </div>

      {/* Right: Guard Active Pill + Live Model Pill + Profile Button */}
      <div className="flex items-center space-x-2.5 shrink-0">
        {sessionFrozen ? (
          <div
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#1A090B] text-[#EF3340] border border-[#EF3340]/60 shadow-[0_0_16px_-6px_rgba(239,51,64,0.5)]"
            title="Session frozen: all tool execution halted"
          >
            <Shield className="w-3.5 h-3.5 text-[#EF3340]" />
            <span>Session Frozen</span>
          </div>
        ) : gatewayHealthy ? (
          <div
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#140A0C] text-[#F5F5F5] border border-[#EF3340]/50 shadow-[0_0_18px_-6px_rgba(239,51,64,0.42)]"
            title="Security Gateway actively enforcing task contracts"
          >
            <Shield className="w-3.5 h-3.5 text-[#EF3340]" />
            <span>Guard Active</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#1A090B] text-[#EF3340] border border-[#EF3340]/60">
            <Shield className="w-3.5 h-3.5 text-[#EF3340]" />
            <span>Gateway Offline</span>
          </div>
        )}

        {providerStatus && (
          <button
            type="button"
            onClick={onNavigateSettings}
            title="View AI provider settings"
            className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs bg-[#0E0E10] text-[#D4D4D8] border border-[#26262B] hover:border-[#EF3340]/45 transition"
          >
            <Box className="w-3.5 h-3.5 text-[#A1A1AA]" />
            <span className="font-mono text-[11px]">
              {providerStatus.active_provider}: {providerStatus.active_model}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onNavigateSettings}
          title="Operator profile & settings"
          aria-label="User profile and settings"
          className="w-8 h-8 rounded-full bg-[#101012] border border-[#2A2A30] hover:border-[#EF3340]/55 flex items-center justify-center text-[#D4D4D8] hover:text-[#F5F5F5] transition"
        >
          <User className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
