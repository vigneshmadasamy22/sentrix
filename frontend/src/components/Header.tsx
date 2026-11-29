import React, { useState } from 'react';
import { Play, Power, Search, User, Sparkles } from 'lucide-react';
import { api } from '../services/api';

interface HeaderProps {
  currentTabName: string;
  onRunDemo?: () => void;
  onOpenWalkthrough?: () => void;
  isRunningDemo?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ currentTabName, onRunDemo, onOpenWalkthrough, isRunningDemo = false }) => {
  const [isFrozen, setIsFrozen] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);

  const toggleSessionFreeze = async () => {
    try {
      if (!isFrozen) {
        await api.freezeSession("sess-default");
        setIsFrozen(true);
        setSessionMsg("SESSION FROZEN — All tool executions suspended!");
      } else {
        await api.unfreezeSession("sess-default");
        setIsFrozen(false);
        setSessionMsg("SESSION ACTIVE — Policy gateway enforcing.");
      }
      setTimeout(() => setSessionMsg(null), 3500);
    } catch (e: any) {
      console.error(e);
    }
  };

  return (
    <header className="h-16 border-b border-[rgba(0,229,255,0.16)] bg-[rgba(11,25,41,0.80)] backdrop-blur-2xl px-8 flex items-center justify-between sticky top-0 z-20 shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
      <div className="flex items-center space-x-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="text-sm font-bold text-[#E6F1FF] tracking-wide font-sans">{currentTabName}</h2>
            <span className="text-[10px] bg-[rgba(0,229,255,0.10)] text-[#00E5FF] border border-[rgba(0,229,255,0.30)] px-2.5 py-0.5 rounded-full font-mono font-semibold tracking-wider">
              ZERO-BYPASS GATEWAY
            </span>
          </div>
          <p className="text-[11px] text-[#8496AA] tracking-tight">
            Intent-Aware Deterministic Runtime Authorization for AI Tools
          </p>
        </div>
      </div>

      <div className="hidden md:flex items-center relative w-72">
        <Search className="w-3.5 h-3.5 text-[#8496AA] absolute left-3 pointer-events-none" />
        <input
          type="text"
          placeholder="Filter actions, tools, policies..."
          className="w-full bg-[rgba(16,36,58,0.60)] border border-[rgba(0,229,255,0.16)] rounded-xl py-1.5 pl-9 pr-3 text-xs text-[#E6F1FF] placeholder-[#8496AA] focus:outline-none focus:border-[#00E5FF]/60 focus:ring-1 focus:ring-[#00E5FF]/30 transition"
        />
      </div>

      <div className="flex items-center space-x-3.5">
        {sessionMsg && (
          <span className="text-xs font-mono text-[#FFB020] animate-pulse bg-[rgba(16,36,58,0.85)] px-3 py-1 rounded-xl border border-[#FFB020]/40 shadow-[0_0_15px_rgba(255,176,32,0.2)]">
            {sessionMsg}
          </span>
        )}

        <button
          onClick={onOpenWalkthrough}
          className="flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[rgba(0,212,166,0.12)] hover:bg-[rgba(0,212,166,0.22)] text-[#00D4A6] border border-[rgba(0,212,166,0.35)] shadow-[0_0_15px_rgba(0,212,166,0.15)] transition duration-200"
          title="Open Step-by-Step 7-Scene Interactive Hackathon Walkthrough"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#00D4A6]" />
          <span>Walkthrough</span>
        </button>

        <button
          onClick={onRunDemo}
          disabled={isRunningDemo}
          className="flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[rgba(0,229,255,0.15)] to-[rgba(0,212,166,0.15)] hover:from-[rgba(0,229,255,0.25)] hover:to-[rgba(0,212,166,0.25)] text-[#00E5FF] border border-[rgba(0,229,255,0.40)] shadow-[0_0_15px_rgba(0,229,255,0.15)] transition duration-200 disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5 text-[#00E5FF] fill-[#00E5FF]/20" />
          <span>{isRunningDemo ? 'Running Live Demo...' : 'Run 3-Min Demo'}</span>
        </button>

        <button
          onClick={toggleSessionFreeze}
          className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-mono font-semibold border transition duration-200 ${
            isFrozen
              ? 'bg-[#FF3B55]/20 text-[#FF3B55] border-[#FF3B55] shadow-[0_0_18px_rgba(255,59,85,0.35)] animate-pulse'
              : 'bg-[rgba(16,36,58,0.70)] text-[#A7B8CC] border-[rgba(0,229,255,0.18)] hover:border-[#FF3B55]/50 hover:text-[#FF3B55]'
          }`}
          title="Emergency Session Freeze: Instantly blocks all agent tool execution"
        >
          <Power className="w-3.5 h-3.5 text-[#FF3B55]" />
          <span>{isFrozen ? 'KILL-SWITCH ENGAGED' : 'Kill-Switch'}</span>
        </button>

        <div className="flex items-center space-x-2 pl-2 border-l border-[rgba(0,229,255,0.14)]">
          <div className="w-8 h-8 rounded-full bg-[rgba(0,229,255,0.10)] border border-[rgba(0,229,255,0.30)] flex items-center justify-center text-[#00E5FF]">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden lg:block text-left">
            <div className="text-[11px] font-semibold text-[#E6F1FF]">SecOps Analyst</div>
            <div className="text-[9px] font-mono text-[#00D4A6]">AUTHENTICATED</div>
          </div>
        </div>
      </div>
    </header>
  );
};
