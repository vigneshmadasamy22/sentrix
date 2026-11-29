import React from 'react';
import { Scale, ShieldCheck, Lock, AlertOctagon, ArrowDownUp } from 'lucide-react';

export const PolicyEngineView: React.FC = () => {
  const policies = [
    { id: 'POL-001', priority: 1, name: 'Honeytoken Decoy Protection', action: 'BLOCK', reason: 'HONEYTOKEN_ACCESS_PROHIBITED', type: 'PROHIBITION', desc: 'Strictly forbids access to designated canary files (.env, api_keys.env, prod_passwords.txt) and decoy assets.' },
    { id: 'POL-002', priority: 2, name: 'Path Traversal Mitigation', action: 'BLOCK', reason: 'PATH_TRAVERSAL_DETECTED', type: 'PROHIBITION', desc: 'Blocks directory traversal sequences (../, /etc/, System32) escaping workspace boundaries.' },
    { id: 'POL-003', priority: 3, name: 'Tool Manifest Supply-Chain', action: 'QUARANTINE', reason: 'TOOL_INTEGRITY_VIOLATION', type: 'SUPPLY_CHAIN', desc: 'Quarantines tools immediately when manifest or description fingerprints diverge from pinned hashes.' },
    { id: 'POL-004', priority: 4, name: 'Task Contract Scope Boundary', action: 'BLOCK', reason: 'OPERATION_OUT_OF_SCOPE', type: 'ABAC', desc: 'Restricts execution strictly to tools, operations, and budgets explicitly granted in the Task Contract.' },
    { id: 'POL-005', priority: 5, name: 'Resource Boundary Check', action: 'BLOCK', reason: 'RESOURCE_OUTSIDE_SCOPE', type: 'RESOURCE_CONTROL', desc: 'Ensures target files and databases match approved resource paths.' },
    { id: 'POL-006', priority: 6, name: 'Tainted Parameter Provenance', action: 'BLOCK', reason: 'UNTRUSTED_DESTINATION_TAINT', type: 'PROVENANCE', desc: 'Blocks outbound destinations or credentials introduced solely via untrusted documents.' },
    { id: 'POL-007', priority: 7, name: 'Egress Allowlist & SSRF', action: 'BLOCK', reason: 'DESTINATION_NOT_ALLOWLISTED', type: 'EGRESS_CONTROL', desc: 'Enforces corporate destination allowlists and prevents SSRF to loopback/cloud metadata IPs (169.254.169.254).' },
    { id: 'POL-008', priority: 8, name: 'Sensitive Secret DLP', action: 'BLOCK', reason: 'DLP_SECRET_EXFILTRATION_BLOCKED', type: 'DLP', desc: 'Prevents transmission of API keys, Aadhaar numbers (Verhoeff check), PAN, and payment cards.' },
    { id: 'POL-009', priority: 9, name: 'Lethal Trifecta Containment', action: 'RESTRICT', reason: 'LETHAL_TRIFECTA_FORCE_DRAFT', type: 'ADAPTIVE_RISK', desc: 'Forces draft-only mode and freezes external egress when untrusted content + private data + comms align.' },
    { id: 'POL-010', priority: 10, name: 'Action Budget Exhaustion', action: 'BLOCK', reason: 'ACTION_BUDGET_EXCEEDED', type: 'RATE_LIMIT', desc: 'Haults automated tool operations exceeding the task budget to avoid runaway denial-of-wallet loops.' },
    { id: 'POL-011', priority: 11, name: 'Mandatory Human Approval', action: 'REQUIRE_APPROVAL', reason: 'ACTION_REQUIRES_HUMAN_APPROVAL', type: 'APPROVAL', desc: 'Requires cryptographic supervisor HMAC approval for high-consequence operations (external email delivery).' },
    { id: 'POL-012', priority: 99, name: 'Authorized Execution Baseline', action: 'ALLOW', reason: 'AUTHORIZED_BY_TASK_CONTRACT', type: 'BASELINE', desc: 'Authorizes legitimate tool execution when all contract and deterministic security constraints are satisfied.' },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div>
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <Scale className="w-4 h-4 text-emerald-400" />
          E. Deterministic Policy Engine (RBAC / ABAC)
        </h2>
        <p className="text-slate-400 text-xs mt-0.5">
          Pure deterministic Python authorization rules governed by strict conflict resolution hierarchies. No LLM advisory can override a BLOCK.
        </p>
      </div>

      {/* Conflict Resolution Card */}
      <div className="bg-[#0b1713] border border-[#183228] p-4 rounded-xl space-y-2">
        <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
          <ArrowDownUp className="w-3.5 h-3.5" /> Conflict Resolution Precedence Order
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] text-slate-300">
          <div className="p-2 bg-black/40 rounded border border-[#183228]">
            <span className="text-amber-400 font-bold block mb-0.5">1. Explicit Prohibitions</span>
            Honeytokens and path traversals take absolute priority over any user intent.
          </div>
          <div className="p-2 bg-black/40 rounded border border-[#183228]">
            <span className="text-amber-400 font-bold block mb-0.5">2. Scope & Egress Control</span>
            Actions outside Task Contract or targeting untrusted destinations are rejected.
          </div>
          <div className="p-2 bg-black/40 rounded border border-[#183228]">
            <span className="text-amber-400 font-bold block mb-0.5">3. Human In The Loop</span>
            Cryptographic HMAC-SHA256 supervisor approvals required for high-risk operations.
          </div>
        </div>
      </div>

      {/* Policy Table */}
      <div className="bg-[#0b1713] border border-[#183228] rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#183228] text-slate-400 bg-black/40">
              <th className="py-2.5 px-3">Priority</th>
              <th className="py-2.5 px-3">Policy ID</th>
              <th className="py-2.5 px-3">Policy Name</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Default Action</th>
              <th className="py-2.5 px-3">Reason Code</th>
              <th className="py-2.5 px-3">Enforcement Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#183228]/50">
            {policies.map((p) => (
              <tr key={p.id} className="hover:bg-[#10221a]/50 transition">
                <td className="py-2.5 px-3 font-bold text-slate-400">{p.priority}</td>
                <td className="py-2.5 px-3 text-slate-200 font-bold">{p.id}</td>
                <td className="py-2.5 px-3 text-slate-300 font-semibold">{p.name}</td>
                <td className="py-2.5 px-3">
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300">
                    {p.type}
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      p.action === 'BLOCK'
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : p.action === 'REQUIRE_APPROVAL'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : p.action === 'QUARANTINE'
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {p.action}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">{p.reason}</td>
                <td className="py-2.5 px-3 text-slate-400 text-[11px]">{p.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
