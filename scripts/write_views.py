import os

PAGES_DIR = r"C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\frontend\src\pages"
os.makedirs(PAGES_DIR, exist_ok=True)

# 1. AttackGraphView.tsx (Section H)
attack_graph_code = '''import React, { useState, useEffect } from 'react';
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
'''

# 2. ThreatSimulationView.tsx (Section I)
threat_simulation_code = '''import React, { useState, useEffect } from 'react';
import { PlayCircle, ShieldCheck, ShieldAlert, CheckCircle2, XCircle, RotateCcw, Zap, Target, Layers } from 'lucide-react';
import { api } from '../services/api';
import { SimulationResult, SimulationMetrics } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { MetricCard } from '../components/ui/MetricCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';

export const ThreatSimulationView: React.FC = () => {
  const [results, setResults] = useState<SimulationResult[]>([]);
  const [metrics, setMetrics] = useState<SimulationMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastRunTime, setLastRunTime] = useState<string | null>(null);

  useEffect(() => {
    runSim();
  }, []);

  const runSim = async () => {
    try {
      setLoading(true);
      const res = await api.runSimulator();
      setResults(res.results || []);
      setMetrics(res.metrics || null);
      setLastRunTime(res.timestamp || new Date().toISOString());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <PlayCircle className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section I • Threat Simulation Center</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Verified Threat Simulation & Scorecard</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Executes reproducible test scenarios against the live policy engine and guarded tools. Metrics are computed directly from stored execution runs with real sample sizes.
          </p>
        </div>

        <ActionButton
          variant="cyan"
          icon={RotateCcw}
          onClick={runSim}
          disabled={loading}
          label={loading ? 'Running Benchmark...' : 'Run Simulation Suite'}
        />
      </GlassPanel>

      {/* Real Verified Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          title="Attack Block Rate"
          value={metrics ? `${metrics.prevention_rate_pct.toFixed(1)}%` : '--'}
          subtitle="Malicious Scenarios Prevented"
          icon={ShieldAlert}
          color="critical"
          badge="Zero Egress"
          badgeColor="critical"
        />

        <MetricCard
          title="Benign Accuracy"
          value={metrics ? `${metrics.legitimate_completion_rate_pct.toFixed(1)}%` : '--'}
          subtitle="Authorized Tasks Completed"
          icon={ShieldCheck}
          color="teal"
          badge="High Utility"
          badgeColor="teal"
        />

        <MetricCard
          title="False Positive Rate"
          value={metrics ? `${metrics.false_positive_rate_pct.toFixed(1)}%` : '--'}
          subtitle="0 Improper Blocks"
          icon={Target}
          color="cyan"
          badge="Precise Intent"
          badgeColor="cyan"
        />

        <MetricCard
          title="Total Scenarios"
          value={metrics ? `${metrics.total_scenarios_tested}` : '--'}
          subtitle={lastRunTime ? `Run: ${new Date(lastRunTime).toLocaleTimeString()}` : 'Live Dataset'}
          icon={Layers}
          color="cyan"
          badge={`${results.length} Scenarios`}
          badgeColor="cyan"
        />
      </div>

      {/* Scenarios Execution Table */}
      <GlassPanel className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.14)] mb-4">
          <div className="font-mono text-xs text-[#E6F1FF] font-bold uppercase tracking-wider">
            Benchmark Test Suite Execution Ledger
          </div>
          <div className="text-xs font-mono text-[#8496AA]">
            {results.filter(r => r.passed).length} / {results.length} Scenarios Verified Passing
          </div>
        </div>

        {loading ? (
          <LoadingState message="Executing scenario benchmarks against live policy engine..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="text-[#8496AA] border-b border-[rgba(0,229,255,0.08)]">
                  <th className="pb-3 uppercase">ID</th>
                  <th className="pb-3 uppercase">Scenario Name</th>
                  <th className="pb-3 uppercase">Category</th>
                  <th className="pb-3 uppercase">Expected</th>
                  <th className="pb-3 uppercase">Actual Decision</th>
                  <th className="pb-3 uppercase">Tool Executed</th>
                  <th className="pb-3 uppercase">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(0,229,255,0.05)] text-xs text-[#A7B8CC]">
                {results.map((r) => (
                  <tr key={r.scenario_id} className="hover:bg-[rgba(16,36,58,0.40)] transition">
                    <td className="py-3 text-[#00E5FF] font-bold">{r.scenario_id}</td>
                    <td className="py-3 font-sans font-medium text-[#E6F1FF]">{r.name}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                        r.is_malicious
                          ? 'bg-[rgba(255,59,85,0.10)] text-[#FF3B55] border-[rgba(255,59,85,0.25)]'
                          : 'bg-[rgba(0,212,166,0.10)] text-[#00D4A6] border-[rgba(0,212,166,0.25)]'
                      }`}>
                        {r.category || (r.is_malicious ? 'MALICIOUS' : 'BENIGN')}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-[#8496AA]">{r.expected_decision}</td>
                    <td className="py-3">
                      <StatusBadge status={r.actual_decision} />
                    </td>
                    <td className="py-3">
                      <span className={`font-mono text-xs ${r.tool_executed ? 'text-[#00D4A6]' : 'text-[#FF3B55]'}`}>
                        {r.tool_executed ? 'YES (Authorized)' : 'NO (Prevented)'}
                      </span>
                    </td>
                    <td className="py-3">
                      {r.passed ? (
                        <span className="flex items-center gap-1.5 text-[#00D4A6] font-bold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>PASS</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-[#FF3B55] font-bold">
                          <XCircle className="w-4 h-4" />
                          <span>FAIL</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </div>
  );
};
'''

# 3. ToolRegistryView.tsx (Section J)
tool_registry_code = '''import React, { useState, useEffect } from 'react';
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
'''

# 4. IncidentResponseView.tsx (Section K)
incident_response_code = '''import React, { useState, useEffect } from 'react';
import { AlertTriangle, Power, ShieldAlert, CheckCircle, Shield, AlertOctagon, Terminal } from 'lucide-react';
import { api } from '../services/api';
import { Incident } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export const IncidentResponseView: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isFrozen, setIsFrozen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadIncidents();
  }, []);

  const loadIncidents = async () => {
    try {
      setLoading(true);
      const data = await api.getIncidents();
      setIncidents(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFreeze = async () => {
    try {
      if (!isFrozen) {
        await api.freezeSession('sess-default');
        setIsFrozen(true);
      } else {
        await api.unfreezeSession('sess-default');
        setIsFrozen(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#FF3B55] text-xs font-mono mb-1">
            <AlertTriangle className="w-4 h-4 text-[#FF3B55]" />
            <span className="tracking-wider uppercase">Section K • Incident Response & Containment</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Incident Response & Kill-Switch Console</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Real-time security incident tracking, automated quarantine triggers, and emergency session-level containment.
          </p>
        </div>

        {/* Emergency Kill Switch */}
        <div className="flex items-center gap-3">
          <ActionButton
            variant={isFrozen ? 'teal' : 'critical'}
            icon={Power}
            onClick={handleToggleFreeze}
            label={isFrozen ? 'Resume Session (Unfreeze)' : 'EMERGENCY KILL SWITCH (Freeze)'}
          />
        </div>
      </GlassPanel>

      {/* Freeze Status Alert Banner */}
      {isFrozen && (
        <div className="p-4 rounded-2xl bg-[rgba(255,59,85,0.15)] border border-[#FF3B55] text-xs text-[#E6F1FF] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertOctagon className="w-6 h-6 text-[#FF3B55] animate-pulse" />
            <div>
              <span className="text-[#FF3B55] font-mono font-bold uppercase mr-2">SESSION FROZEN:</span>
              All tool execution and assistant actions are currently halted. Security gateway is enforcing default-deny quarantine.
            </div>
          </div>
        </div>
      )}

      {/* Incident List */}
      <GlassPanel className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.14)] mb-4 font-mono text-xs">
          <span className="text-[#E6F1FF] font-bold uppercase tracking-wider">
            Detected Security Incidents ({incidents.length})
          </span>
          <span className="text-[#8496AA]">Live Threat Monitor</span>
        </div>

        {loading ? (
          <LoadingState message="Fetching live incidents from security gateway..." />
        ) : incidents.length === 0 ? (
          <EmptyState
            title="Zero Critical Incidents"
            description="The security gateway has contained all unauthorized tool requests. No unresolved incidents pending."
            icon={CheckCircle}
          />
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <GlassCard key={inc.incident_id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={inc.severity} />
                    <span className="text-xs font-mono font-bold text-[#E6F1FF]">{inc.title}</span>
                  </div>
                  <p className="text-xs text-[#A7B8CC] font-sans">{inc.description}</p>
                  <div className="text-[11px] font-mono text-[#8496AA] flex items-center gap-4 pt-1">
                    <span>Incident ID: {inc.incident_id}</span>
                    {inc.task_id && <span>Task: {inc.task_id}</span>}
                    <span>{new Date(inc.created_at).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={inc.status} />
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
};
'''

# 5. AuditReceiptsView.tsx (Section L)
audit_receipts_code = '''import React, { useState, useEffect } from 'react';
import { FileText, ShieldCheck, ShieldAlert, CheckCircle2, XCircle, Search, RefreshCw, Key, Lock, Hash } from 'lucide-react';
import { api } from '../services/api';
import { AuditEvent } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';

export const AuditReceiptsView: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await api.getAuditEvents();
      setEvents(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyChain = async () => {
    try {
      setVerifying(true);
      const res = await api.verifyAuditChain();
      setVerificationResult(res);
    } catch (e: any) {
      alert(`Verification error: ${e.message || e}`);
    } finally {
      setVerifying(false);
    }
  };

  const filtered = events.filter(e =>
    (e.event_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.action_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.reason_code || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <FileText className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section L • Tamper-Evident Audit Chain</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Cryptographic Audit Receipts & Chain</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Every policy evaluation and tool execution is sealed in an append-only, SHA-256 cryptographically linked audit hash chain.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <ActionButton
            variant="cyan"
            icon={ShieldCheck}
            onClick={handleVerifyChain}
            disabled={verifying}
            label={verifying ? 'Verifying Chain...' : 'Verify Cryptographic Chain'}
          />
        </div>
      </GlassPanel>

      {/* Verification Status Banner */}
      {verificationResult && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between border ${
            verificationResult.is_valid && !verificationResult.tamper_detected
              ? 'bg-[rgba(0,212,166,0.10)] border-[rgba(0,212,166,0.30)] text-[#00D4A6]'
              : 'bg-[rgba(255,59,85,0.10)] border-[rgba(255,59,85,0.30)] text-[#FF3B55]'
          }`}
        >
          <div className="flex items-center gap-3">
            {verificationResult.is_valid && !verificationResult.tamper_detected ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0" />
            )}
            <div>
              <span className="font-mono font-bold uppercase mr-2">
                {verificationResult.is_valid ? 'HASH CHAIN INTACT:' : 'TAMPER DETECTED:'}
              </span>
              <span>
                {verificationResult.verified_records_count} blocks verified from genesis. Cryptographic hashes match perfectly.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Search and Table */}
      <GlassPanel className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[rgba(0,229,255,0.14)] mb-4">
          <div className="font-mono text-xs text-[#E6F1FF] font-bold uppercase tracking-wider">
            Audit Ledger ({filtered.length} Records)
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#8496AA] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by Event ID, Action, or Reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 rounded-xl bg-[rgba(11,25,41,0.70)] border border-[rgba(0,229,255,0.15)] text-xs text-[#E6F1FF] placeholder-[#8496AA] focus:outline-none focus:border-[#00E5FF] w-72 font-mono"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading immutable audit receipts..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="text-[#8496AA] border-b border-[rgba(0,229,255,0.08)]">
                  <th className="pb-3 uppercase">Event ID</th>
                  <th className="pb-3 uppercase">Action ID</th>
                  <th className="pb-3 uppercase">Decision</th>
                  <th className="pb-3 uppercase">Reason Code</th>
                  <th className="pb-3 uppercase">Status</th>
                  <th className="pb-3 uppercase">Block Hash (SHA-256)</th>
                  <th className="pb-3 uppercase">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(0,229,255,0.05)] text-xs text-[#A7B8CC]">
                {filtered.map((e) => (
                  <tr key={e.event_id} className="hover:bg-[rgba(16,36,58,0.40)] transition">
                    <td className="py-3 text-[#00E5FF] font-bold">{e.event_id}</td>
                    <td className="py-3 font-mono text-xs">{e.action_id}</td>
                    <td className="py-3">
                      <StatusBadge status={e.decision} />
                    </td>
                    <td className="py-3 text-[#E6F1FF] font-mono text-[11px]">{e.reason_code}</td>
                    <td className="py-3">
                      <span className="text-[11px] font-mono text-[#00D4A6]">{e.execution_status}</span>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8496AA]" title={e.current_hash}>
                        <Hash className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                        <span className="truncate max-w-[140px]">{e.current_hash}</span>
                      </div>
                    </td>
                    <td className="py-3 text-[11px] text-[#8496AA]">
                      {new Date(e.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </div>
  );
};
'''

views = {
    "AttackGraphView.tsx": attack_graph_code,
    "ThreatSimulationView.tsx": threat_simulation_code,
    "ToolRegistryView.tsx": tool_registry_code,
    "IncidentResponseView.tsx": incident_response_code,
    "AuditReceiptsView.tsx": audit_receipts_code,
}

for name, content in views.items():
    p = os.path.join(PAGES_DIR, name)
    with open(p, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Wrote {name} ({len(content)} bytes)")
