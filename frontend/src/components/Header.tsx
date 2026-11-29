import React, { useState } from 'react';
import { ShieldCheck, Play, Power, AlertOctagon, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

interface HeaderProps {
  currentTabName: string;
  onRunDemo?: () => void;
  isRunningDemo?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ currentTabName, onRunDemo, isRunningDemo = false }) => {
  const [isFrozen, setIsFrozen] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);

  const toggleSessionFreeze = async () => {
    try {
      if (!isFrozen) {
        await api.freezeSession("sess-default");
        setIsFrozen(true);
        setSessionMsg("SESSION FROZEN — All tool execution suspended!");
      } else {
        await api.unfreezeSession("sess-default");
        setIsFrozen(false);
        setSessionMsg("SESSION ACTIVE — Authorization active.");
      }
      setTimeout(() => setSessionMsg(null), 3000);
    } catch (e: any) {
      console.error(e);
    }
  };

  return (
    <header className="h-14 border-b border-[#183228] bg-[#091510] px-6 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <h2 className="text-sm font-bold text-slate-100 tracking-wide">{currentTabName}</h2>
        <span className="text-[10px] bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-mono">
          EXECUTION GATEWAY ENFORCED
        </span>
      </div>

      <div className="flex items-center space-x-3">
        {sessionMsg && (
          <span className="text-xs font-mono text-amber-300 animate-pulse bg-black/40 px-2 py-1 rounded border border-amber-500/30">
            {sessionMsg}
          </span>
        )}

        {/* Live 3-Min Demo Trigger */}
        <button
          onClick={onRunDemo}
          disabled={isRunningDemo}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 transition disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5 text-amber-400" />
          <span>{isRunningDemo ? 'Running Live Demo...' : 'Run 3-Min Live Demo'}</span>
        </button>

        {/* Emergency Kill-Switch Toggle */}
        <button
          onClick={toggleSessionFreeze}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium border transition ${
            isFrozen
              ? 'bg-red-500/20 text-red-300 border-red-500 animate-pulse'
              : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-red-500/50 hover:text-red-400'
          }`}
          title="Emergency Session Freeze: Instantly blocks all agent tool execution"
        >
          <Power className="w-3.5 h-3.5 text-red-400" />
          <span>{isFrozen ? 'KILL-SWITCH ENGAGED' : 'Kill-Switch'}</span>
        </button>
      </div>
    </header>
  );
};
