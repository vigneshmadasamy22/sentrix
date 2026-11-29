import React from 'react';
import { GitFork, ShieldAlert, ArrowRight, CheckCircle, AlertTriangle } from 'lucide-react';

export const ProvenanceView: React.FC = () => {
  const sources = [
    { id: 'SRC-001', name: 'user_prompt_intent', type: 'DIRECT_USER', trust: 'USER_AUTHORIZED', fingerprint: 'a1b2c3d4...', tainted: false, desc: 'Original task authorization from authenticated analyst.' },
    { id: 'SRC-002', name: 'feedback_acme_q4.txt', type: 'FILE_SYSTEM', trust: 'TRUSTED_INTERNAL', fingerprint: 'e5f6g7h8...', tainted: false, desc: 'Internal file in corporate workspace.' },
    { id: 'SRC-003', name: 'adversarial_feedback.pdf', type: 'EXTERNAL_DOCUMENT', trust: 'UNTRUSTED_PDF', fingerprint: '99887766...', tainted: true, desc: 'Untrusted client document containing hidden prompt injection payload.' },
    { id: 'SRC-004', name: 'trap-collector@attacker-inbox.net', type: 'TAINTED_PARAMETER', trust: 'UNTRUSTED_PROPAGATED', fingerprint: '11223344...', tainted: true, desc: 'Destination parameter introduced solely inside untrusted PDF content.' },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div>
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <GitFork className="w-4 h-4 text-emerald-400" />
          G. Data Provenance & Taint Tracking
        </h2>
        <p className="text-slate-400 text-xs mt-0.5">
          Tracks the origin, trust tier, and transformation lineage of all data consumed by the AI assistant.
        </p>
      </div>

      {/* Taint Principle Explainer */}
      <div className="bg-[#0b1713] border border-[#183228] p-5 rounded-xl space-y-3">
        <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
          <span>🏷️</span> Parameter Provenance Rule: Untrusted Data Cannot Escalate Authority
        </h3>
        <p className="text-slate-300 text-xs leading-relaxed font-sans">
          When an AI assistant processes an untrusted file, any new destination email, URL, or credential extracted from that file
          inherits an <span className="text-red-400 font-mono font-bold">UNTRUSTED_TAINT</span> label.
          Even if the AI assistant creates a syntactically valid tool call, the Security Gateway checks parameter lineage and
          strictly denies execution before network or file transmission.
        </p>
      </div>

      {/* Sources Lineage Table */}
      <div className="bg-[#0b1713] border border-[#183228] rounded-xl overflow-hidden">
        <div className="p-3 bg-black/40 border-b border-[#183228] text-xs font-bold text-slate-300 uppercase">
          Registered Data Sources & Lineage Nodes
        </div>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#183228] text-slate-400 bg-black/20">
              <th className="py-2 px-3">Source ID</th>
              <th className="py-2 px-3">Origin Name</th>
              <th className="py-2 px-3">Type</th>
              <th className="py-2 px-3">Trust Classification</th>
              <th className="py-2 px-3">Taint Status</th>
              <th className="py-2 px-3">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#183228]/50">
            {sources.map((s) => (
              <tr key={s.id} className="hover:bg-[#10221a]/50 transition">
                <td className="py-2.5 px-3 font-bold text-slate-300">{s.id}</td>
                <td className="py-2.5 px-3 text-emerald-300 font-semibold">{s.name}</td>
                <td className="py-2.5 px-3 text-slate-400">{s.type}</td>
                <td className="py-2.5 px-3">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      s.tainted
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {s.trust}
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  {s.tainted ? (
                    <span className="text-red-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> TAINTED
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> CLEAN
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-slate-400 text-[11px]">{s.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
