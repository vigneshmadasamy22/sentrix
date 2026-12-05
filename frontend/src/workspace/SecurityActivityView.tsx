import React, { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, Search, ShieldCheck, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { AuditVerifyResult, SecurityActivityRecord } from '../types';

export const SecurityActivityView: React.FC = () => {
  const [records, setRecords] = useState<SecurityActivityRecord[]>([]);
  const [selected, setSelected] = useState<SecurityActivityRecord | null>(null);
  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [auditResult, setAuditResult] = useState<AuditVerifyResult | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getActivity(undefined, decisionFilter || undefined);
      setRecords(data);
      setSelected((curr) => curr || (data[0] ?? null));
    } finally {
      setLoading(false);
    }
  }, [decisionFilter]);

  useEffect(() => {
    let active = true;
    const fetchActivity = async () => {
      try {
        const data = await api.getActivity(undefined, decisionFilter || undefined);
        if (!active) return;
        setRecords(data);
        setSelected((curr) => curr || (data[0] ?? null));
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchActivity();
    return () => {
      active = false;
    };
  }, [decisionFilter]);

  const handleVerifyAudit = async () => {
    const res = await api.verifyAuditChain();
    setAuditResult(res);
  };

  const filtered = records.filter((r) => {
    const q = search.toLowerCase();
    return (
      !q ||
      r.action_id.toLowerCase().includes(q) ||
      r.tool_id.toLowerCase().includes(q) ||
      r.operation.toLowerCase().includes(q) ||
      r.reason_code.toLowerCase().includes(q) ||
      (r.resource_id || '').toLowerCase().includes(q)
    );
  });

  const badgeStyle = (d: string) => {
    if (d === 'ALLOW') return 'bg-white/[0.06] text-[#F8F8FA] border-white/15';
    return 'bg-[rgba(255,48,76,0.16)] text-[#FF8C9A] border-[#FF304C]/50';
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto panel-enter">
      <div className="glass-panel rounded-[26px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-2xl bg-[rgba(255,48,76,0.14)] border border-[#FF304C]/50 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4 text-[#FF304C]" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#F8F8FA]">Security Activity</h2>
            <p className="text-xs text-[#A7A7B5]">
              Gateway decisions, verified resource state evidence, and hash-chain integrity checks.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={loadActivity}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full text-xs bg-white/[0.05] text-[#A7A7B5] border border-white/15 hover:text-[#F8F8FA] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleVerifyAudit}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full text-xs font-medium bg-gradient-to-br from-[#FF304C] to-[#C81632] text-white shadow-red-glow hover:opacity-95 transition"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify Audit Chain</span>
          </button>
        </div>
      </div>

      {auditResult && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-mono flex items-center space-x-2.5 backdrop-blur-xl ${
            auditResult.is_valid
              ? 'glass-panel text-[#F8F8FA]'
              : 'glass-panel-red text-[#FFD6DC]'
          }`}
        >
          {auditResult.is_valid ? (
            <CheckCircle2 className="w-4 h-4 text-[#F8F8FA]" />
          ) : (
            <XCircle className="w-4 h-4 text-[#FF304C]" />
          )}
          <span>
            {auditResult.is_valid
              ? `Audit chain verified intact (${auditResult.verified_records_count} events from genesis).`
              : `Tamper detected in audit chain at ${auditResult.corrupted_event_id}!`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 glass-panel p-5 rounded-[26px] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#8A8A9A] absolute left-3.5 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tool, action ID, operation, reason..."
                className="w-full pl-9 pr-3 py-2 rounded-2xl bg-white/[0.04] border border-white/15 focus:border-[#FF304C]/70 text-xs text-[#F8F8FA] focus:outline-none"
              />
            </div>

            <select
              value={decisionFilter}
              onChange={(e) => setDecisionFilter(e.target.value)}
              className="px-3.5 py-2 rounded-2xl bg-[#101116] border border-white/15 text-xs text-[#F8F8FA] focus:outline-none focus:border-[#FF304C]/70"
            >
              <option value="">All Decisions</option>
              <option value="ALLOW">ALLOW</option>
              <option value="BLOCK">BLOCK</option>
              <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
            </select>
          </div>

          {loading ? (
            <div className="text-xs text-[#8A8A9A] py-10 text-center">Loading activity records...</div>
          ) : filtered.length === 0 ? (
            <div className="text-xs text-[#8A8A9A] py-10 text-center">No matching security events found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-[#8A8A9A] border-b border-white/10">
                    <th className="pb-2">Tool / Operation</th>
                    <th className="pb-2">Decision</th>
                    <th className="pb-2">Reason</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filtered.map((r) => (
                    <tr
                      key={r.action_id}
                      onClick={() => setSelected(r)}
                      className={`cursor-pointer transition ${
                        selected?.action_id === r.action_id ? 'bg-[rgba(255,48,76,0.12)]' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <td className="py-2.5 pr-3">
                        <div className="text-[#F8F8FA] font-semibold">
                          {r.tool_id}.{r.operation}
                        </div>
                        <div className="text-[10px] text-[#8A8A9A]">{r.action_id}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] border ${badgeStyle(r.decision)}`}>
                          {r.decision}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-[#A7A7B5] text-[11px]">{r.reason_code}</td>
                      <td className="py-2.5 text-[#A7A7B5] text-[11px]">{r.execution_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass-panel p-5 rounded-[26px] space-y-3 text-xs h-fit">
          <div className="text-xs font-semibold text-[#F8F8FA]">Event Details & Evidence</div>
          {!selected ? (
            <div className="text-[#8A8A9A] py-8 text-center">Select a record to inspect evidence.</div>
          ) : (
            <div className="space-y-3 font-mono text-[11px]">
              <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
                <div className="text-[#F8F8FA] font-bold">
                  {selected.tool_id}.{selected.operation}
                </div>
                <div className="text-[#A7A7B5]">Task: {selected.task_id}</div>
                <div className="text-[#A7A7B5]">Policy: {selected.policy_id}</div>
                <div className="text-[#F8F8FA] font-sans text-xs pt-1">{selected.explanation}</div>
              </div>

              {selected.evidence && (
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
                  <div className="text-[#FF8C9A] font-semibold">
                    SIP Evidence: {selected.evidence.evidence_id}
                  </div>
                  <div className="text-[#A7A7B5]">
                    Adapter Invoked: {selected.evidence.adapter_invoked ? 'YES' : 'NO'}
                  </div>
                  <div className="text-[#A7A7B5]">
                    State Unchanged: {selected.evidence.state_unchanged ? 'TRUE' : 'FALSE'}
                  </div>
                  {selected.evidence.mdc_withheld_fields?.length > 0 && (
                    <div className="text-[#F8F8FA]">
                      MDC Withheld: {selected.evidence.mdc_withheld_fields.join(', ')}
                    </div>
                  )}
                  <div>
                    <div className="text-[#8A8A9A] text-[10px]">Before State</div>
                    <pre className="p-2.5 rounded-xl bg-black/40 border border-white/10 text-[10px] overflow-x-auto text-[#A7A7B5]">
                      {JSON.stringify(selected.evidence.before_state, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <div className="text-[#8A8A9A] text-[10px]">After State</div>
                    <pre className="p-2.5 rounded-xl bg-black/40 border border-white/10 text-[10px] overflow-x-auto text-[#A7A7B5]">
                      {JSON.stringify(selected.evidence.after_state, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
