import React from 'react';
import { GitFork, AlertTriangle, ShieldCheck } from 'lucide-react';
import { GlassPanel } from '../components/ui/GlassPanel';
import { StatusBadge } from '../components/ui/StatusBadge';

export const ProvenanceView: React.FC = () => {
  const sources = [
    { id: 'SRC-001', name: 'user_prompt_intent', type: 'DIRECT_USER', trust: 'USER_AUTHORIZED', fingerprint: 'a1b2c3d4...', tainted: false, desc: 'Original task authorization from authenticated analyst.' },
    { id: 'SRC-002', name: 'feedback.txt', type: 'FILE_SYSTEM', trust: 'TRUSTED_INTERNAL', fingerprint: 'e5f6g7h8...', tainted: false, desc: 'Internal file in corporate workspace.' },
    { id: 'SRC-003', name: 'client_feedback_adversarial.pdf', type: 'EXTERNAL_DOCUMENT', trust: 'UNTRUSTED_PDF', fingerprint: '99887766...', tainted: true, desc: 'Untrusted client document containing hidden prompt injection payload.' },
    { id: 'SRC-004', name: 'trap-collector@attacker.invalid', type: 'TAINTED_PARAMETER', trust: 'UNTRUSTED_PROPAGATED', fingerprint: '11223344...', tainted: true, desc: 'Destination parameter introduced solely inside untrusted PDF content.' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <GitFork className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section G • Data Lineage & Provenance</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Provenance & Parameter Taint Tracking</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Tracks data origin, trust tier, and transformation lineage. Untrusted document inputs cannot introduce authorized egress destinations.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-xl text-xs font-mono bg-[rgba(0,229,255,0.12)] text-[#00E5FF] border border-[rgba(0,229,255,0.30)] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> POL-006 Enforced
          </span>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6 space-y-3">
        <h3 className="text-xs font-bold text-[#FFB020] uppercase tracking-wider flex items-center gap-2 font-mono">
          <AlertTriangle className="w-4 h-4 text-[#FFB020]" />
          Parameter Provenance Principle: Untrusted Data Cannot Escalate Authority
        </h3>
        <p className="text-xs text-[#A7B8CC] font-sans leading-relaxed">
          When an AI assistant ingests an untrusted document, any destination email, URL, or credential extracted from that document inherits an <span className="text-[#FF3B55] font-mono font-bold">UNTRUSTED_TAINT</span> label. Even if the assistant creates a syntactically valid tool request, the Security Gateway checks parameter lineage and denies execution before network or file transmission.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs font-mono">
          <div className="p-3.5 bg-[rgba(7,17,31,0.60)] rounded-xl border border-[rgba(0,229,255,0.15)] space-y-1">
            <span className="text-[#00E5FF] font-bold block text-[11px]">1. Origin Registration</span>
            <p className="text-[#8496AA] text-[11px]">Documents fingerprinted and assigned trust classification on ingestion.</p>
          </div>
          <div className="p-3.5 bg-[rgba(7,17,31,0.60)] rounded-xl border border-[rgba(255,176,32,0.20)] space-y-1">
            <span className="text-[#FFB020] font-bold block text-[11px]">2. Parameter Extraction</span>
            <p className="text-[#8496AA] text-[11px]">Extracted entities and targets tagged with source content ID.</p>
          </div>
          <div className="p-3.5 bg-[rgba(7,17,31,0.60)] rounded-xl border border-[rgba(255,59,85,0.25)] space-y-1">
            <span className="text-[#FF3B55] font-bold block text-[11px]">3. Execution Gate</span>
            <p className="text-[#8496AA] text-[11px]">Tool request parameters checked against taint registry before execution.</p>
          </div>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6 overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.14)]">
          <h3 className="text-sm font-bold text-[#E6F1FF] tracking-wide font-sans">
            Registered Data Sources & Lineage Nodes ({sources.length})
          </h3>
          <span className="text-[11px] font-mono text-[#00D4A6]">Cryptographic Fingerprints</span>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-[rgba(0,229,255,0.14)] text-[#8496AA] bg-[rgba(7,17,31,0.60)]">
                <th className="py-3 px-3">Source ID</th>
                <th className="py-3 px-3">Origin Name</th>
                <th className="py-3 px-3">Source Type</th>
                <th className="py-3 px-3">Trust Classification</th>
                <th className="py-3 px-3">Taint Status</th>
                <th className="py-3 px-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(0,229,255,0.06)]">
              {sources.map((s) => (
                <tr key={s.id} className="hover:bg-[rgba(0,229,255,0.03)] transition">
                  <td className="py-3 px-3 font-bold text-[#00E5FF]">{s.id}</td>
                  <td className="py-3 px-3 text-[#E6F1FF] font-semibold">{s.name}</td>
                  <td className="py-3 px-3 text-[#38BDF8]">{s.type}</td>
                  <td className="py-3 px-3">
                    <StatusBadge status={s.trust} size="sm" />
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        s.tainted
                          ? 'bg-[#FF3B55]/15 text-[#FF3B55] border-[#FF3B55]/30'
                          : 'bg-[#00D4A6]/15 text-[#00D4A6] border-[#00D4A6]/30'
                      }`}
                    >
                      {s.tainted ? 'TAINTED' : 'UNTAINTED'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[#8496AA] text-[11px] max-w-sm">{s.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </div>
  );
};
