import React, { useState, useEffect } from 'react';
import { Wrench, ShieldCheck, AlertOctagon, CheckCircle2, Lock, ShieldAlert, Key } from 'lucide-react';
import { api } from '../services/api';
import { RegisteredTool } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';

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
      setTools(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleQuarantineToggle = async (toolId: string, isQuarantined: boolean) => {
    try {
      if (isQuarantined) {
        await api.releaseTool(toolId);
      } else {
        await api.quarantineTool(toolId, 'Administrator initiated security quarantine check.');
      }
      await loadTools();
    } catch (e: any) {
      alert(`Error toggling quarantine: ${e.message || e}`);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <Wrench className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section J • Tool Registry & Supply Chain</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Tool Registry & Manifest Pinning</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Guarded tool registration, cryptographic manifest hash pinning, and automated quarantine triggers for poisoned tools.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-xl text-xs font-mono bg-[rgba(0,229,255,0.12)] text-[#00E5FF] border border-[rgba(0,229,255,0.30)] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Zero-Bypass Architecture Enforced</span>
          </span>
        </div>
      </GlassPanel>

      {/* Security Architecture Guarantees */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard>
          <div className="flex items-center gap-2 text-[#00E5FF] font-mono text-xs font-bold mb-2">
            <Key className="w-4 h-4" />
            <span>Ephemeral Ticket Gating</span>
          </div>
          <p className="text-xs text-[#A7B8CC] leading-relaxed">
            Every guarded tool checks for an HMAC-signed ticket minted exclusively by the Security Gateway. Direct tool invocations are rejected closed.
          </p>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-2 text-[#00D4A6] font-mono text-xs font-bold mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Manifest Hash Verification</span>
          </div>
          <p className="text-xs text-[#A7B8CC] leading-relaxed">
            Tool parameter schemas and executable entry points are cryptographically hashed with SHA-256 to prevent unauthorized tool modification.
          </p>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-2 text-[#FF3B55] font-mono text-xs font-bold mb-2">
            <AlertOctagon className="w-4 h-4" />
            <span>Automated Quarantine</span>
          </div>
          <p className="text-xs text-[#A7B8CC] leading-relaxed">
            Upon detection of supply-chain tampering or repeated prompt injections, any tool adapter can be isolated immediately.
          </p>
        </GlassCard>
      </div>

      {/* Registered Tools Grid */}
      {loading ? (
        <LoadingState message="Loading registered tool adapters and manifests..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tools.map((tool) => (
            <GlassCard key={tool.tool_id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#E6F1FF] font-mono">{tool.name}</h3>
                    <span className="text-[11px] text-[#8496AA] font-mono">ID: {tool.tool_id} • v{tool.version}</span>
                  </div>
                  <StatusBadge
                    status={tool.quarantined ? 'QUARANTINE' : 'HEALTHY'}
                    label={tool.quarantined ? 'QUARANTINED' : 'ACTIVE'}
                  />
                </div>

                <div className="p-3 rounded-xl bg-[rgba(11,25,41,0.70)] border border-[rgba(0,229,255,0.10)] font-mono text-xs space-y-2 mb-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8496AA]">Manifest SHA-256:</span>
                    <span className="text-[#00E5FF] truncate max-w-[200px]" title={tool.manifest_hash}>
                      {tool.manifest_hash}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8496AA]">Auth Level:</span>
                    <span className="text-[#E6F1FF]">{tool.required_auth_level}</span>
                  </div>
                  <div className="text-[11px]">
                    <span className="text-[#8496AA]">Operations: </span>
                    <span className="text-[#A7B8CC]">
                      {tool.permitted_operations && tool.permitted_operations.join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[rgba(0,229,255,0.08)] flex items-center justify-between">
                <span className="text-xs text-[#8496AA] font-mono">
                  {tool.quarantined ? 'Adapter Execution Blocked' : 'Normal Gateway Guard Active'}
                </span>
                <ActionButton
                  size="sm"
                  variant={tool.quarantined ? 'teal' : 'critical'}
                  onClick={() => handleQuarantineToggle(tool.tool_id, tool.quarantined)}
                  label={tool.quarantined ? 'Release Tool' : 'Quarantine Tool'}
                />
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
};
