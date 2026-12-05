import React, { useCallback, useEffect, useState } from 'react';
import { GitBranch, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { TraceSpanItem } from '../types';

export const TracesView: React.FC = () => {
  const [spans, setSpans] = useState<TraceSpanItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTraces = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.getTraces(undefined, 100);
      setSpans([...list].reverse());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const list = await api.getTraces(undefined, 100);
        if (active) setSpans([...list].reverse());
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
            <GitBranch className="w-4 h-4 text-[#FF304C]" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#F8F8FA]">
              Correlated Execution Traces (OpenTelemetry)
            </h2>
            <p className="text-xs text-[#A7A7B5]">
              Safe metadata correlation across AI requests, gateway evaluations, and protected tool workers (no raw secrets exported).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadTraces}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full text-xs bg-white/[0.05] text-[#F8F8FA] border border-white/10 hover:border-[#FF304C]/50 transition"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#FF304C]" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="glass-panel rounded-[26px] p-5">
        {loading ? (
          <div className="text-xs text-[#A7A7B5] py-10 text-center">Loading trace spans...</div>
        ) : spans.length === 0 ? (
          <div className="text-xs text-[#A7A7B5] py-10 text-center">
            No OpenTelemetry spans recorded yet. Send a chat prompt or tool request to generate trace correlation.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="text-[#A7A7B5] border-b border-white/[0.08]">
                  <th className="pb-2.5">Stage Span</th>
                  <th className="pb-2.5">Trace ID</th>
                  <th className="pb-2.5">Tool / Decision</th>
                  <th className="pb-2.5">Status</th>
                  <th className="pb-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {spans.map((sp) => (
                  <tr key={sp.span_id} className="hover:bg-white/[0.03] transition">
                    <td className="py-2.5 pr-3 text-[#F8F8FA] font-semibold">{sp.name}</td>
                    <td className="py-2.5 pr-3 text-[#A7A7B5]">{sp.trace_id.slice(0, 14)}...</td>
                    <td className="py-2.5 pr-3 text-[#A7A7B5]">
                      {sp.attributes?.tool_id
                        ? `${String(sp.attributes.tool_id)}.${String(sp.attributes.operation || '')} (${String(sp.attributes.decision || 'EVAL')})`
                        : String(sp.attributes?.stage || 'turn')}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] border ${
                          sp.attributes?.decision === 'BLOCK'
                            ? 'bg-[#FF304C]/15 text-[#FF304C] border-[#FF304C]/45'
                            : 'bg-white/[0.05] text-[#F8F8FA] border-white/10'
                        }`}
                      >
                        {sp.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-[#A7A7B5] text-[10.5px]">{sp.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
