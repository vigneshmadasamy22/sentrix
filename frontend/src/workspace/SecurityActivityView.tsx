import React, { useEffect, useState } from 'react';
import { Activity, Search, ShieldCheck, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { SecurityActivityRecord } from '../types';

export const SecurityActivityView: React.FC = () => {
  const [records, setRecords] = useState<SecurityActivityRecord[]>([]);
  const [selected, setSelected] = useState<SecurityActivityRecord | null>(null);
  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [auditResult, setAuditResult] = useState<any>(null);

  useEffect(() => {
    loadActivity();
  }, [decisionFilter]);

  const loadActivity = async () => {
    setLoading(true);
    try {
      const data = await api.getActivity(undefined, decisionFilter || undefined);
      setRecords(data);
      if (data.length > 0 && !selected) setSelected(data[0]);
    } finally {
      setLoading(false);
    }
  };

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
    if (d === 'ALLOW') return 'bg-[#00D4A6]/15 text-[#00D4A6] border-[#00D4A6]/35';
    if (d === 'REQUIRE_APPROVAL') return 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/35';
    return 'bg-[#FF3B55]/15 text-[#FF3B55] border-[#FF3B55]/35';
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Controls & Audit Integrity Check */}
      <div className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Activity className="w-5 h-5 text-[#00D4A6]" />
          <div>
            <h2 className="text-base font-semibold text-[#E6F1FF]">Security Activity & SIP Evidence</h2>
            <p className="text-xs text-[#A7B8CC]">
              Actual gateway decisions, before/after protected resource states, and cryptographic audit verification.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={loadActivity}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-mono bg-[#07111F] text-[#A7B8CC] border border-[rgba(0,229,255,0.16)] hover:text-[#E6F1FF]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleVerifyAudit}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-mono font-semibold bg-[#00D4A6]/15 text-[#00D4A6] border border-[#00D4A6]/40 hover:bg-[#00D4A6]/25"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify Audit Hash Chain</span>
          </button>
        </div>
      </div>

      {auditResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-mono flex items-center space-x-2.5 ${
            auditResult.is_valid
              ? 'bg-[#00D4A6]/10 border-[#00D4A6]/35 text-[#00D4A6]'
              : 'bg-[#FF3B55]/10 border-[#FF3B55]/35 text-[#FF3B55]'
          }`}
        >
          {auditResult.is_valid ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          <span>
            {auditResult.is_valid
              ? `Audit chain verified intact: ${auditResult.verified_records_count} events from genesis.`
              : `Tamper detected in audit chain at ${auditResult.corrupted_event_id}!`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Searchable Operation List */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#8496AA] absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search action ID, tool, operation, reason..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.16)] text-xs text-[#E6F1FF] font-mono"
              />
            </div>

            <select
              value={decisionFilter}
              onChange={(e) => setDecisionFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.16)] text-xs text-[#E6F1FF] font-mono"
            >
              <option value="">All Decisions</option>
              <option value="ALLOW">ALLOW</option>
              <option value="BLOCK">BLOCK</option>
              <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
            </select>
          </div>

          {loading ? (
            <div className="text-xs font-mono text-[#8496AA] py-10 text-center">Loading activity records...</div>
          ) : filtered.length === 0 ? (
            <div className="text-xs text-[#8496AA] py-10 text-center">No matching activity records recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-[#8496AA] border-b border-[rgba(0,229,255,0.10)]">
                    <th className="pb-2">Tool / Operation</th>
                    <th className="pb-2">Decision</th>
                    <th className="pb-2">Reason</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(0,229,255,0.06)]">
                  {filtered.map((r) => (
                    <tr
                      key={r.action_id}
                      onClick={() => setSelected(r)}
                      className={`cursor-pointer transition ${
                        selected?.action_id === r.action_id
                          ? 'bg-[#0F1D2E]'
                          : 'hover:bg-[#07111F]/60'
                      }`}
                    >
                      <td className="py-2.5 pr-3">
                        <div className="text-[#E6F1FF] font-semibold">
                          {r.tool_id}.{r.operation}
                        </div>
                        <div className="text-[10px] text-[#8496AA]">{r.action_id}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] border ${badgeStyle(r.decision)}`}>
                          {r.decision}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-[#A7B8CC] text-[11px]">{r.reason_code}</td>
                      <td className="py-2.5 text-[#A7B8CC] text-[11px]">{r.execution_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail & SIP Inspector */}
        <div className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-3 text-xs">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8496AA]">
            Selected Record & Evidence
          </div>
          {!selected ? (
            <div className="text-[#8496AA] py-8 text-center">Select a record to inspect evidence.</div>
          ) : (
            <div className="space-y-3 font-mono text-[11px]">
              <div className="p-3 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.12)] space-y-1.5">
                <div className="text-[#E6F1FF] font-bold">
                  {selected.tool_id}.{selected.operation}
                </div>
                <div className="text-[#A7B8CC]">Task: {selected.task_id}</div>
                <div className="text-[#A7B8CC]">User: {selected.user_id} | Agent: {selected.agent_id}</div>
                <div className="text-[#A7B8CC]">Policy: {selected.policy_id}</div>
                <div className="text-[#E6F1FF] font-sans text-xs pt-1">{selected.explanation}</div>
              </div>

              {selected.evidence && (
                <div className="p-3 rounded-xl bg-[#07111F] border border-[rgba(0,212,166,0.22)] space-y-2">
                  <div className="text-[#00D4A6] font-semibold">
                    SIP Proof: {selected.evidence.evidence_id}
                  </div>
                  <div className="text-[#A7B8CC]">
                    Adapter Invoked: {selected.evidence.adapter_invoked ? 'YES' : 'NO'}
                  </div>
                  <div className="text-[#A7B8CC]">
                    State Unchanged: {selected.evidence.state_unchanged ? 'TRUE' : 'FALSE'}
                  </div>
                  {selected.evidence.mdc_withheld_fields?.length > 0 && (
                    <div className="text-[#00D4A6]">
                      MDC Withheld: {selected.evidence.mdc_withheld_fields.join(', ')}
                    </div>
                  )}
                  <div>
                    <div className="text-[#8496AA] text-[10px]">Before State:</div>
                    <pre className="p-2 rounded bg-[#0B1929] text-[10px] overflow-x-auto text-[#A7B8CC]">
                      {JSON.stringify(selected.evidence.before_state, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <div className="text-[#8496AA] text-[10px]">After State:</div>
                    <pre className="p-2 rounded bg-[#0B1929] text-[10px] overflow-x-auto text-[#A7B8CC]">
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
