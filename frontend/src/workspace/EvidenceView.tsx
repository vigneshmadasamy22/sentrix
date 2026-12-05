import React, { useCallback, useEffect, useState } from 'react';
import { FileCheck2, RefreshCw, ShieldCheck, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { SIPEvidence } from '../types';

export const EvidenceView: React.FC = () => {
  const [items, setItems] = useState<SIPEvidence[]>([]);
  const [selected, setSelected] = useState<SIPEvidence | null>(null);
  const [loading, setLoading] = useState(true);

  const loadEvidence = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.getEvidence();
      setItems(list);
      setSelected((curr) => curr || (list[0] ?? null));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const list = await api.getEvidence();
        if (!active) return;
        setItems(list);
        setSelected((curr) => curr || (list[0] ?? null));
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchInitial();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-4 max-w-6xl mx-auto panel-enter">
      <div className="glass-panel rounded-[26px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-2xl bg-[rgba(255,48,76,0.14)] border border-[#FF304C]/50 flex items-center justify-center">
            <FileCheck2 className="w-4 h-4 text-[#FF304C]" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#F8F8FA]">
              Security Impact Proof (SIP) Evidence
            </h2>
            <p className="text-xs text-[#A7A7B5]">
              Verifiable before-and-after protected resource snapshots recorded independently of AI claims.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadEvidence}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full text-xs bg-white/[0.05] text-[#F8F8FA] border border-white/10 hover:border-[#FF304C]/50 transition"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#FF304C]" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass-panel rounded-[26px] p-5">
          {loading ? (
            <div className="text-xs text-[#A7A7B5] py-10 text-center">Loading SIP records...</div>
          ) : items.length === 0 ? (
            <div className="text-xs text-[#A7A7B5] py-10 text-center">
              No SIP verification records recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-[#A7A7B5] border-b border-white/[0.08]">
                    <th className="pb-2.5">Evidence / Tool</th>
                    <th className="pb-2.5">Verdict</th>
                    <th className="pb-2.5">Target Exists</th>
                    <th className="pb-2.5">Adapter</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {items.map((ev) => {
                    const isBlocked = ev.decision !== 'ALLOW';
                    return (
                      <tr
                        key={ev.evidence_id}
                        onClick={() => setSelected(ev)}
                        className={`cursor-pointer transition ${
                          selected?.evidence_id === ev.evidence_id
                            ? 'bg-[rgba(255,48,76,0.10)]'
                            : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-2.5 pr-3">
                          <div className="text-[#F8F8FA] font-semibold">
                            {ev.tool_id}.{ev.operation}
                          </div>
                          <div className="text-[10px] text-[#A7A7B5]">{ev.evidence_id}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] border ${
                              isBlocked
                                ? 'bg-[#FF304C]/15 text-[#FF304C] border-[#FF304C]/45'
                                : 'bg-white/[0.06] text-[#F8F8FA] border-white/15'
                            }`}
                          >
                            {ev.verification_verdict || ev.decision}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-[#A7A7B5]">
                          {ev.target_exists === false ? 'FALSE' : 'TRUE'}
                        </td>
                        <td className="py-2.5 text-[#A7A7B5]">
                          {ev.adapter_invoked ? 'INVOKED' : 'HALTED'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass-panel rounded-[26px] p-5 space-y-3 text-xs h-fit">
          <div className="text-xs font-semibold text-[#F8F8FA] flex items-center space-x-2">
            {selected?.decision !== 'ALLOW' ? (
              <ShieldAlert className="w-4 h-4 text-[#FF304C]" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#F8F8FA]" />
            )}
            <span>Verification Report</span>
          </div>

          {!selected ? (
            <div className="text-[#A7A7B5] py-8 text-center">Select a proof row to inspect snapshots.</div>
          ) : (
            <div className="space-y-3 font-mono text-[11px]">
              <div className="p-3 rounded-2xl bg-black/40 border border-white/10 space-y-1">
                <div className="text-[#F8F8FA] font-semibold">{selected.evidence_id}</div>
                <div className="text-[#A7A7B5]">Scope: {selected.proof_scope || 'verified'}</div>
                <div className="text-[#A7A7B5]">Reason: {selected.reason_code}</div>
                <div className="text-[#A7A7B5] truncate" title={selected.integrity_hash}>
                  SHA-256: {selected.integrity_hash}
                </div>
              </div>

              <div>
                <div className="text-[10px] text-[#A7A7B5] mb-1">Before State</div>
                <pre className="p-2.5 rounded-2xl bg-black/50 border border-white/10 text-[10px] overflow-x-auto text-[#A7A7B5]">
                  {JSON.stringify(selected.before_state, null, 2)}
                </pre>
              </div>

              <div>
                <div className="text-[10px] text-[#A7A7B5] mb-1">After State</div>
                <pre className="p-2.5 rounded-2xl bg-black/50 border border-white/10 text-[10px] overflow-x-auto text-[#A7A7B5]">
                  {JSON.stringify(selected.after_state, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
