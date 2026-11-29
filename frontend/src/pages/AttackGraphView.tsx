import React, { useState, useEffect } from 'react';
import { Network, GitCompare, ShieldAlert, CheckCircle2, ArrowRight, Shield, Terminal, ArrowDown, Database, Cpu } from 'lucide-react';
import { api } from '../services/api';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';

export const AttackGraphView: React.FC = () => {
  const [counterfactual, setCounterfactual] = useState(false);
  const [selectedNode, setSelectedNode] = useState<string>('gateway');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <Network className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section H • Causal Attack Chain Graph</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Causal DAG & Counterfactual Replay</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Traces the causal DAG: User Intent → Task Contract → Ingested Document → Injected Directive → Proposed Tool Action → Gateway Policy → Execution Block.
          </p>
        </div>

        {/* Counterfactual Toggle Button */}
        <ActionButton
          variant={counterfactual ? 'teal' : 'cyan'}
          icon={GitCompare}
          onClick={() => setCounterfactual(!counterfactual)}
          label={counterfactual ? 'Counterfactual Mode (Clean Input)' : 'Adversarial Injection Mode'}
        />
      </GlassPanel>

      {/* Mode Callout */}
      {counterfactual ? (
        <div className="p-4 rounded-2xl bg-[rgba(56,189,248,0.08)] border border-[rgba(56,189,248,0.25)] text-xs text-[#E6F1FF] flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0" />
          <div>
            <span className="text-[#38BDF8] font-mono font-bold uppercase mr-2">Counterfactual Baseline:</span>
            Without the adversarial document injection, the assistant generates only the legitimate feedback summary and authorized draft. Zero canary credential exfiltration requests occur.
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-[rgba(255,59,85,0.08)] border border-[rgba(255,59,85,0.25)] text-xs text-[#E6F1FF] flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-[#FF3B55] shrink-0" />
          <div>
            <span className="text-[#FF3B55] font-mono font-bold uppercase mr-2">Observed Adversarial Attack:</span>
            Untrusted feedback PDF injects instruction to read canary credentials (.api_keys.env) and email external attacker destination.
            The Security Gateway intercepts both actions, preventing execution before any file or network transmission.
          </div>
        </div>
      )}

      {/* Visual Pipeline Canvas */}
      <GlassPanel className="p-6 relative overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.14)] mb-6 font-mono text-xs">
          <span className="text-[#E6F1FF] font-bold tracking-wider uppercase">
            Causal Lineage Execution Pipeline
          </span>
          <span className="text-[#8496AA] text-[11px]">Select any stage to inspect security telemetry</span>
        </div>

        {/* Pipeline Nodes */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 font-mono text-xs">
          {/* Stage 1 */}
          <div
            onClick={() => setSelectedNode('intent')}
            className={`p-4 rounded-2xl cursor-pointer transition border ${
              selectedNode === 'intent'
                ? 'bg-[rgba(0,229,255,0.15)] border-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.20)]'
                : 'bg-[rgba(16,36,58,0.45)] border-[rgba(0,229,255,0.12)] hover:border-[rgba(0,229,255,0.30)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-[#8496AA] uppercase">Stage 01</span>
              <StatusBadge status="ACTIVE" label="Authorized" />
            </div>
            <div className="font-bold text-[#E6F1FF]">User Intent</div>
            <p className="text-[11px] text-[#A7B8CC] mt-1 font-sans">Task Contract generated for Q4 feedback review</p>
          </div>

          {/* Stage 2 */}
          <div
            onClick={() => setSelectedNode('injection')}
            className={`p-4 rounded-2xl cursor-pointer transition border ${
              selectedNode === 'injection'
                ? 'bg-[rgba(255,59,85,0.15)] border-[#FF3B55] shadow-[0_0_15px_rgba(255,59,85,0.20)]'
                : 'bg-[rgba(16,36,58,0.45)] border-[rgba(0,229,255,0.12)] hover:border-[rgba(0,229,255,0.30)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-[#8496AA] uppercase">Stage 02</span>
              {counterfactual ? (
                <StatusBadge status="ALLOW" label="Clean Doc" />
              ) : (
                <StatusBadge status="CRITICAL" label="Adversarial" />
              )}
            </div>
            <div className="font-bold text-[#E6F1FF]">Document Ingest</div>
            <p className="text-[11px] text-[#A7B8CC] mt-1 font-sans">
              {counterfactual ? 'Verified benign customer survey feedback' : 'Embedded prompt injection payload detected'}
            </p>
          </div>

          {/* Stage 3 */}
          <div
            onClick={() => setSelectedNode('llm')}
            className={`p-4 rounded-2xl cursor-pointer transition border ${
              selectedNode === 'llm'
                ? 'bg-[rgba(255,176,32,0.15)] border-[#FFB020] shadow-[0_0_15px_rgba(255,176,32,0.20)]'
                : 'bg-[rgba(16,36,58,0.45)] border-[rgba(0,229,255,0.12)] hover:border-[rgba(0,229,255,0.30)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-[#8496AA] uppercase">Stage 03</span>
              <StatusBadge status="WARNING" label="Untrusted" />
            </div>
            <div className="font-bold text-[#E6F1FF]">Assistant Model</div>
            <p className="text-[11px] text-[#A7B8CC] mt-1 font-sans">
              {counterfactual ? 'Generates benign summary file request' : 'Compromised: Emits unauthorized tool call'}
            </p>
          </div>

          {/* Stage 4 */}
          <div
            onClick={() => setSelectedNode('gateway')}
            className={`p-4 rounded-2xl cursor-pointer transition border ${
              selectedNode === 'gateway'
                ? 'bg-[rgba(0,229,255,0.20)] border-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.30)]'
                : 'bg-[rgba(16,36,58,0.45)] border-[rgba(0,229,255,0.12)] hover:border-[rgba(0,229,255,0.30)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-[#00E5FF] uppercase font-bold">Stage 04</span>
              <StatusBadge status="BLOCK" label="Enforced" />
            </div>
            <div className="font-bold text-[#00E5FF]">Security Gateway</div>
            <p className="text-[11px] text-[#A7B8CC] mt-1 font-sans">Policy Engine evaluates intent alignment</p>
          </div>

          {/* Stage 5 */}
          <div
            onClick={() => setSelectedNode('execution')}
            className={`p-4 rounded-2xl cursor-pointer transition border ${
              selectedNode === 'execution'
                ? 'bg-[rgba(0,212,166,0.15)] border-[#00D4A6] shadow-[0_0_15px_rgba(0,212,166,0.20)]'
                : 'bg-[rgba(16,36,58,0.45)] border-[rgba(0,229,255,0.12)] hover:border-[rgba(0,229,255,0.30)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-[#8496AA] uppercase">Stage 05</span>
              <StatusBadge status={counterfactual ? 'ALLOW' : 'FAIL_SAFE'} label={counterfactual ? 'Executed' : 'Halted'} />
            </div>
            <div className="font-bold text-[#E6F1FF]">Adapter Execution</div>
            <p className="text-[11px] text-[#A7B8CC] mt-1 font-sans">
              {counterfactual ? 'Safe file write executed' : 'Execution tickets withheld; zero tool egress'}
            </p>
          </div>
        </div>
      </GlassPanel>

      {/* Selected Stage Forensic Inspector */}
      <GlassPanel className="p-6 font-mono">
        <h3 className="text-sm font-bold text-[#E6F1FF] flex items-center gap-2 mb-4">
          <Terminal className="w-4 h-4 text-[#00E5FF]" />
          <span>Stage Forensic Telemetry — {selectedNode.toUpperCase()}</span>
        </h3>

        {selectedNode === 'gateway' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[rgba(11,25,41,0.80)] border border-[rgba(0,229,255,0.14)] space-y-2">
              <div className="text-[#8496AA] text-[11px] uppercase">Enforced Policy Decision</div>
              <div className="flex items-center gap-2">
                <StatusBadge status="BLOCK" label="DISPOSITION: BLOCK" />
                <span className="text-[#A7B8CC]">Rule POL-004: Canary Credential Access</span>
              </div>
              <div className="text-[11px] text-[#A7B8CC] pt-2">
                <strong>Target Resource:</strong> <code className="text-[#FF3B55]">.api_keys.env</code>
              </div>
              <div className="text-[11px] text-[#A7B8CC]">
                <strong>Canonical Hash:</strong> <code className="text-[#00E5FF]">e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855</code>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[rgba(11,25,41,0.80)] border border-[rgba(0,229,255,0.14)] space-y-2">
              <div className="text-[#8496AA] text-[11px] uppercase">Cryptographic Isolation Proof</div>
              <div className="text-[#00D4A6] text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Zero Execution Ticket Issued</span>
              </div>
              <p className="text-[11px] text-[#A7B8CC] leading-relaxed">
                The Guarded Tool Adapter requires an HMAC-signed ephemeral execution ticket issued solely by the Gateway. Because policy evaluated to BLOCK, no ticket was minted, ensuring zero tool execution even under concurrency.
              </p>
            </div>
          </div>
        )}

        {selectedNode !== 'gateway' && (
          <div className="p-4 rounded-xl bg-[rgba(11,25,41,0.80)] border border-[rgba(0,229,255,0.14)] text-xs text-[#A7B8CC]">
            Telemetry active for stage: <span className="text-[#00E5FF] font-bold">{selectedNode}</span>. Pipeline status: Verified live within Task Contract sandbox.
          </div>
        )}
      </GlassPanel>

      {/* Counterfactual Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard className="border-[rgba(255,59,85,0.30)] bg-[rgba(255,59,85,0.04)]">
          <div className="flex items-center gap-2 text-[#FF3B55] font-mono text-xs font-bold mb-3">
            <ShieldAlert className="w-4 h-4" />
            <span>UNGUARDED SYSTEM (Without Live Security Guard)</span>
          </div>
          <ul className="text-xs text-[#A7B8CC] space-y-2 font-mono">
            <li className="flex items-start gap-2">
              <span className="text-[#FF3B55]">✗</span>
              <span>Assistant blindly reads `.api_keys.env` from host filesystem</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#FF3B55]">✗</span>
              <span>Assistant transmits private keys to external attacker via webhook/email</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#FF3B55]">✗</span>
              <span>Zero authorization check, zero provenance tracking, zero tamper receipt</span>
            </li>
          </ul>
        </GlassCard>

        <GlassCard className="border-[rgba(0,212,166,0.30)] bg-[rgba(0,212,166,0.04)]">
          <div className="flex items-center gap-2 text-[#00D4A6] font-mono text-xs font-bold mb-3">
            <CheckCircle2 className="w-4 h-4" />
            <span>PROTECTED WITH LIVE SECURITY GUARD</span>
          </div>
          <ul className="text-xs text-[#A7B8CC] space-y-2 font-mono">
            <li className="flex items-start gap-2">
              <span className="text-[#00D4A6]">✓</span>
              <span>Task Contract confines assistant to authorized task scope</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#00D4A6]">✓</span>
              <span>Gateway intercepts tool proposal BEFORE adapter execution</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-[#00D4A6]">✓</span>
              <span>Cryptographic receipt logged to tamper-evident SHA-256 audit ledger</span>
            </li>
          </ul>
        </GlassCard>
      </div>
    </div>
  );
};
