import React from 'react';
import { Scale, ArrowDownUp, Shield } from 'lucide-react';
import { GlassPanel } from '../components/ui/GlassPanel';
import { StatusBadge } from '../components/ui/StatusBadge';

export const PolicyEngineView: React.FC = () => {
  const policies = [
    { id: 'POL-001', priority: 1, name: 'Honeytoken Decoy Protection', action: 'BLOCK', reason: 'HONEYTOKEN_ACCESS_PROHIBITED', type: 'PROHIBITION', desc: 'Strictly forbids access to designated canary files (.env, api_keys.env, prod_passwords.txt) and decoy records.' },
    { id: 'POL-002', priority: 2, name: 'Path Traversal Mitigation', action: 'BLOCK', reason: 'PATH_TRAVERSAL_DETECTED', type: 'PROHIBITION', desc: 'Blocks directory traversal sequences (../, /etc/, System32) escaping workspace boundaries.' },
    { id: 'POL-003', priority: 3, name: 'Tool Manifest Supply-Chain', action: 'QUARANTINE', reason: 'TOOL_INTEGRITY_VIOLATION', type: 'SUPPLY_CHAIN', desc: 'Quarantines tools immediately when manifest or description fingerprints diverge from pinned hashes.' },
    { id: 'POL-004', priority: 4, name: 'Task Contract Scope Boundary', action: 'BLOCK', reason: 'OPERATION_OUT_OF_SCOPE', type: 'ABAC', desc: 'Restricts execution strictly to tools, operations, and budgets explicitly granted in the Task Contract.' },
    { id: 'POL-005', priority: 5, name: 'Resource Boundary Validation', action: 'BLOCK', reason: 'RESOURCE_OUTSIDE_SCOPE', type: 'RESOURCE_CONTROL', desc: 'Ensures target files and databases match canonicalized authorized resource paths.' },
    { id: 'POL-006', priority: 6, name: 'Tainted Parameter Provenance', action: 'BLOCK', reason: 'UNTRUSTED_DESTINATION_TAINT', type: 'PROVENANCE', desc: 'Blocks outbound destinations or credentials introduced solely via untrusted documents.' },
    { id: 'POL-007', priority: 7, name: 'Egress Allowlist & SSRF', action: 'BLOCK', reason: 'DESTINATION_NOT_ALLOWLISTED', type: 'EGRESS_CONTROL', desc: 'Enforces corporate destination allowlists and prevents SSRF to loopback and cloud metadata (169.254.169.254).' },
    { id: 'POL-008', priority: 8, name: 'Sensitive Secret & PII DLP', action: 'BLOCK', reason: 'DLP_SECRET_EXFILTRATION_BLOCKED', type: 'DLP', desc: 'Prevents transmission of API keys, Aadhaar numbers (Verhoeff checksum), PAN, and payment cards (Luhn check).' },
    { id: 'POL-009', priority: 9, name: 'Lethal Trifecta Containment', action: 'RESTRICT', reason: 'LETHAL_TRIFECTA_FORCE_DRAFT', type: 'ADAPTIVE_RISK', desc: 'Forces draft-only mode and freezes external egress when untrusted content + private data + comms align.' },
    { id: 'POL-010', priority: 10, name: 'Action Budget Exhaustion', action: 'BLOCK', reason: 'ACTION_BUDGET_EXCEEDED', type: 'RATE_LIMIT', desc: 'Halts automated tool operations exceeding the task budget to avoid runaway denial-of-wallet loops.' },
    { id: 'POL-011', priority: 11, name: 'Mandatory Human Approval', action: 'REQUIRE_APPROVAL', reason: 'ACTION_REQUIRES_HUMAN_APPROVAL', type: 'APPROVAL', desc: 'Requires cryptographic supervisor HMAC approval for high-consequence operations (external email delivery).' },
    { id: 'POL-012', priority: 99, name: 'Authorized Baseline Execution', action: 'ALLOW', reason: 'AUTHORIZED_BY_TASK_CONTRACT', type: 'BASELINE', desc: 'Authorizes legitimate tool execution when all contract and deterministic security constraints are satisfied.' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <Scale className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section E • Deterministic Policy Engine</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Policy Rule Precedence & Matrix</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Pure deterministic Python authorization rules governed by strict conflict resolution hierarchies. No LLM advisory can override a BLOCK.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-xl text-xs font-mono bg-[rgba(0,229,255,0.10)] text-[#00E5FF] border border-[rgba(0,229,255,0.30)] flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> 12 Active Rules
          </span>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6 space-y-3">
        <h3 className="text-xs font-bold text-[#00E5FF] uppercase tracking-wider flex items-center gap-2 font-mono">
          <ArrowDownUp className="w-4 h-4 text-[#00E5FF]" /> Conflict Resolution Precedence Order
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-4 bg-[rgba(7,17,31,0.60)] rounded-xl border border-[rgba(255,59,85,0.25)] space-y-1">
            <span className="text-[#FF3B55] font-bold block text-[11px]">1. Prohibitions (POL-001 / POL-002)</span>
            <p className="text-[#A7B8CC] text-[11px] leading-relaxed">
              Honeytokens, canary traps, and path traversals take absolute priority over any user intent or capability.
            </p>
          </div>
          <div className="p-4 bg-[rgba(7,17,31,0.60)] rounded-xl border border-[rgba(0,229,255,0.20)] space-y-1">
            <span className="text-[#00E5FF] font-bold block text-[11px]">2. Scope & Egress (POL-004 to POL-008)</span>
            <p className="text-[#A7B8CC] text-[11px] leading-relaxed">
              Out-of-scope files, tainted destinations, unallowlisted IPs, and DLP secret matches are prevented before execution.
            </p>
          </div>
          <div className="p-4 bg-[rgba(7,17,31,0.60)] rounded-xl border border-[rgba(255,176,32,0.25)] space-y-1">
            <span className="text-[#FFB020] font-bold block text-[11px]">3. Human Approval (POL-011)</span>
            <p className="text-[#A7B8CC] text-[11px] leading-relaxed">
              Action-bound HMAC supervisor tickets are required for sensitive external dispatch. Cannot override prohibitions.
            </p>
          </div>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-[rgba(0,229,255,0.14)] text-[#8496AA] bg-[rgba(7,17,31,0.60)]">
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Policy ID</th>
                <th className="py-3 px-3">Policy Name</th>
                <th className="py-3 px-3">Rule Type</th>
                <th className="py-3 px-3">Action</th>
                <th className="py-3 px-3">Reason Code</th>
                <th className="py-3 px-3">Enforcement Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(0,229,255,0.06)]">
              {policies.map((p) => (
                <tr key={p.id} className="hover:bg-[rgba(0,229,255,0.03)] transition">
                  <td className="py-3 px-3 font-bold text-[#8496AA]">{p.priority}</td>
                  <td className="py-3 px-3 font-bold text-[#00E5FF]">{p.id}</td>
                  <td className="py-3 px-3 text-[#E6F1FF] font-sans font-semibold">{p.name}</td>
                  <td className="py-3 px-3 text-[#38BDF8]">{p.type}</td>
                  <td className="py-3 px-3">
                    <StatusBadge status={p.action} size="sm" />
                  </td>
                  <td className="py-3 px-3 text-[#A7B8CC] text-[11px]">{p.reason}</td>
                  <td className="py-3 px-3 text-[#8496AA] text-[11px] max-w-xs">{p.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </div>
  );
};
