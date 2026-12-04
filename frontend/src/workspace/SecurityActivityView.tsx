import React, { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, Search, ShieldCheck, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { SecurityActivityRecord } from '../types';

export const SecurityActivityView: React.FC = () => {
  const [records, setRecords] = useState<SecurityActivityRecord[]>([]);
  const [selected, setSelected] = useState<SecurityActivityRecord | null>(null);
  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [auditResult, setAuditResult] = useState<any>(null);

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
    loadActivity();
  }, [loadActivity]);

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
    if (d === 'ALLOW') return 'bg-[#171717] text-[#F5F5F5] border-[#2E2E35]';
    return 'bg-[#EF3340]/15 text-[#EF3340] border-[#EF3340]/45';
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <ShieldAlert className="w-5 h-5 text-[#EF3340]" />
          <div>
            <h2 className="text-base font-semibold text-[#F5F5F5]">Security Activity</h2>
            <p className="text-xs text-[#A1A1AA]">
              Gateway decisions, verified resource state evidence, and hash-chain integrity checks.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={loadActivity}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs bg-[#171717] text-[#A1A1AA] border border-[#26262B] hover:text-[#F5F5F5] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleVerifyAudit}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EF3340] text-white hover:bg-[#D92B38] transition"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify Audit Chain</span>
          </button>
        </div>
      </div>

      {auditResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-mono flex items-center space-x-2.5 ${
            auditResult.is_valid
              ? 'bg-[#101010] border-[#2E2E35] text-[#F5F5F5]'
              : 'bg-[#171717] border-[#EF3340]/50 text-[#EF3340]'
          }`}
        >
          {auditResult.is_valid ? (
            <CheckCircle2 className="w-4 h-4 text-[#F5F5F5]" />
          ) : (
            <XCircle className="w-4 h-4 text-[#EF3340]" />
          )}
          <span>
            {auditResult.is_valid
              ? `Audit chain verified intact (${auditResult.verified_records_count} events from genesis).`
              : `Tamper detected in audit chain at ${auditResult.corrupted_event_id}!`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#101010] border border-[#242429] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tool, action ID, operation, reason..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#050505] border border-[#26262B] focus:border-[#EF3340]/70 text-xs text-[#F5F5F5] focus:outline-none"
              />
            </div>

            <select
              value={decisionFilter}
              onChange={(e) => setDecisionFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#050505] border border-[#26262B] text-xs text-[#F5F5F5] focus:outline-none"
            >
              <option value="">All Decisions</option>
              <option value="ALLOW">ALLOW</option>
              <option value="BLOCK">BLOCK</option>
              <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
            </select>
          </div>

          {loading ? (
            <div className="text-xs text-[#71717A] py-10 text-center">Loading activity records...</div>
          ) : filtered.length === 0 ? (
            <div className="text-xs text-[#71717A] py-10 text-center">No matching security events found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-[#71717A] border-b border-[#1E1E22]">
                    <th className="pb-2">Tool / Operation</th>
                    <th className="pb-2">Decision</th>
                    <th className="pb-2">Reason</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#18181C]">
                  {filtered.map((r) => (
                    <tr
                      key={r.action_id}
                      onClick={() => setSelected(r)}
                      className={`cursor-pointer transition ${
                        selected?.action_id === r.action_id ? 'bg-[#171717]' : 'hover:bg-[#141417]'
                      }`}
                    >
                      <td className="py-2.5 pr-3">
                        <div className="text-[#F5F5F5] font-semibold">
                          {r.tool_id}.{r.operation}
                        </div>
                        <div className="text-[10px] text-[#71717A]">{r.action_id}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] border ${badgeStyle(r.decision)}`}>
                          {r.decision}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-[#A1A1AA] text-[11px]">{r.reason_code}</td>
                      <td className="py-2.5 text-[#A1A1AA] text-[11px]">{r.execution_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] space-y-3 text-xs h-fit">
          <div className="text-xs font-semibold text-[#F5F5F5]">Event Details & Evidence</div>
          {!selected ? (
            <div className="text-[#71717A] py-8 text-center">Select a record to inspect evidence.</div>
          ) : (
            <div className="space-y-3 font-mono text-[11px]">
              <div className="p-3 rounded-xl bg-[#08080A] border border-[#1E1E22] space-y-1.5">
                <div className="text-[#F5F5F5] font-bold">
                  {selected.tool_id}.{selected.operation}
                </div>
                <div className="text-[#A1A1AA]">Task: {selected.task_id}</div>
                <div className="text-[#A1A1AA]">Policy: {selected.policy_id}</div>
                <div className="text-[#F5F5F5] font-sans text-xs pt-1">{selected.explanation}</div>
              </div>

              {selected.evidence && (
                <div className="p-3 rounded-xl bg-[#08080A] border border-[#26262B] space-y-2">
                  <div className="text-[#EF3340] font-semibold">
                    SIP Evidence: {selected.evidence.evidence_id}
                  </div>
                  <div className="text-[#A1A1AA]">
                    Adapter Invoked: {selected.evidence.adapter_invoked ? 'YES' : 'NO'}
                  </div>
                  <div className="text-[#A1A1AA]">
                    State Unchanged: {selected.evidence.state_unchanged ? 'TRUE' : 'FALSE'}
                  </div>
                  {selected.evidence.mdc_withheld_fields?.length > 0 && (
                    <div className="text-[#F5F5F5]">
                      MDC Withheld: {selected.evidence.mdc_withheld_fields.join(', ')}
                    </div>
                  )}
                  <div>
                    <div className="text-[#71717A] text-[10px]">Before State</div>
                    <pre className="p-2 rounded bg-[#050505] border border-[#1A1A1E] text-[10px] overflow-x-auto text-[#A1A1AA]">
                      {JSON.stringify(selected.evidence.before_state, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <div className="text-[#71717A] text-[10px]">After State</div>
                    <pre className="p-2 rounded bg-[#050505] border border-[#1A1A1E] text-[10px] overflow-x-auto text-[#A1A1AA]">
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
