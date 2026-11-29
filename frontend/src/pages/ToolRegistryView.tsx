import React, { useState, useEffect } from 'react';
import { Wrench, ShieldCheck, AlertOctagon, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../services/api';
import { RegisteredTool } from '../types';

export const ToolRegistryView: React.FC = () => {
  const [tools, setTools] = useState<RegisteredTool[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTools();
  }, []);

  const loadTools = async () => {
    try {
      setLoading(true);
      const data = await api.getTools();
      setTools(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div>
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <Wrench className="w-4 h-4 text-emerald-400" />
          J. Tool Registry & Supply-Chain Integrity Monitor
        </h2>
        <p className="text-slate-400 text-xs mt-0.5">
          Guarded tool registration, cryptographic manifest pinning, and automated quarantine triggers for poisoned tools.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tools.map((tool) => (
          <div
            key={tool.tool_id}
            className={`p-5 rounded-xl border bg-[#0b1713] space-y-3 transition ${
              tool.quarantined ? 'border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.15)]' : 'border-[#183228]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#183228] pb-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-200 text-sm">{tool.name}</span>
                <span className="text-[10px] text-slate-500 font-mono">({tool.tool_id})</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  tool.quarantined
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 animate-pulse'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}
              >
                {tool.quarantined ? 'QUARANTINED' : 'ACTIVE & VERIFIED'}
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between text-slate-400">
                <span>Version:</span>
                <span className="text-slate-200 font-mono">{tool.version}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Auth Tier:</span>
                <span className="text-amber-300 font-bold">{tool.required_auth_level}</span>
              </div>
              <div className="text-slate-400">
                <span>Permitted Operations:</span>
                <div className="text-emerald-400 font-mono mt-0.5">
                  {tool.permitted_operations.join(', ')}
                </div>
              </div>
              <div className="text-slate-400 pt-1">
                <span>Pinned Manifest Hash (SHA-256):</span>
                <div className="text-slate-400 font-mono text-[10px] bg-black/50 p-1.5 rounded truncate mt-0.5">
                  {tool.manifest_hash}
                </div>
              </div>
            </div>

            {tool.quarantined && (
              <div className="p-2.5 bg-purple-950/30 border border-purple-500/30 rounded text-[11px] text-purple-300">
                Quarantine Alert: {tool.quarantine_reason || 'Manifest hash divergence detected.'}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
