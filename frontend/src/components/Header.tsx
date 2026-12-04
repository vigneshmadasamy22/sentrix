import React from 'react';
import { Cpu, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ProviderStatus } from '../types';

interface HeaderProps {
  title: string;
  providerStatus: ProviderStatus | null;
  gatewayHealthy: boolean;
  sessionFrozen: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  providerStatus,
  gatewayHealthy,
  sessionFrozen,
}) => {
  return (
    <header className="h-16 border-b border-[rgba(0,229,255,0.12)] bg-[#0B1929]/85 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
      <div>
        <h1 className="text-sm font-semibold text-[#E6F1FF]">{title}</h1>
        <p className="text-[11px] text-[#8496AA]">
          Task-scoped runtime authorization for AI tools and uploaded content
        </p>
      </div>

      <div className="flex items-center space-x-3">
        {/* AI Provider Indicator */}
        <div
          className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-mono border ${
            providerStatus?.is_real_ai
              ? 'bg-[rgba(0,212,166,0.10)] text-[#00D4A6] border-[rgba(0,212,166,0.30)]'
              : 'bg-[rgba(255,176,32,0.10)] text-[#FFB020] border-[rgba(255,176,32,0.30)]'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>
            {providerStatus
              ? `${providerStatus.active_provider}: ${providerStatus.active_model}`
              : 'Checking AI provider...'}
          </span>
        </div>

        {/* Session Lock / Gateway Health */}
        {sessionFrozen ? (
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-mono bg-[#FF3B55]/15 text-[#FF3B55] border border-[#FF3B55]/40">
            <Lock className="w-3.5 h-3.5" />
            <span>SESSION FROZEN</span>
          </div>
        ) : gatewayHealthy ? (
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-mono bg-[rgba(16,36,58,0.80)] text-[#A7B8CC] border border-[rgba(0,229,255,0.18)]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00D4A6]" />
            <span>Gateway Enforcing</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-mono bg-[#FF3B55]/15 text-[#FF3B55] border border-[#FF3B55]/40">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Gateway Disconnected</span>
          </div>
        )}
      </div>
    </header>
  );
};
