import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, ShieldAlert, Send, Filter, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { AuditEvent } from '../types';

export const LiveToolActivity: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterDecision, setFilterDecision] = useState<string>('ALL');

  // Test tool form state
  const [testTool, setTestTool] = useState('file_tool');
  const [testOp, setTestOp] = useState('read_file');
  const [testResource, setTestResource] = useState('feedback.txt');
  const [testDest, setTestDest] = useState('');
  const [testParams, setTestParams] = useState('{"path": "feedback.txt"}');
  const [testResponse, setTestResponse] = useState<any>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const evs = await api.getAuditEvents();
      setEvents(evs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleTestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let parsedParams = {};
      try {
        parsedParams = JSON.parse(testParams);
      } catch {
        parsedParams = { raw: testParams };
      }

      const payload = {
        action_id: `act-manual-${Date.now().toString().slice(-6)}`,
        task_id: "task_demo_q4_summary",
        session_id: "sess-default",
        tool_id: testTool,
        operation: testOp,
        resource_id: testResource || undefined,
        destination: testDest || undefined,
        parameters: parsedParams
      };

      const res = await api.executeAction(payload);
      setTestResponse(res);
      await loadEvents();
    } catch (err: any) {
      setTestResponse({ error: err.message });
    }
  };

  const filtered = filterDecision === 'ALL'
    ? events
    : events.filter(e => e.decision === filterDecision);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono">
      {/* Header banner */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            B. Live AI Tool Interception Stream
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Intercepts every tool request proposed by the AI Assistant before tool execution.
          </p>
        </div>
        <button
          onClick={loadEvents}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-[#10221a] hover:bg-[#152e23] text-emerald-300 border border-emerald-500/30 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Manual Test Dispatcher */}
      <div className="bg-[#0b1713] border border-[#183228] p-5 rounded-xl space-y-4">
        <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
          <span>⚡</span> Send Test Request to Security Gateway
        </h3>
        <form onSubmit={handleTestSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Tool ID</label>
            <select
              value={testTool}
              onChange={(e) => setTestTool(e.target.value)}
              className="w-full bg-black/60 border border-[#183228] rounded px-2.5 py-1.5 text-slate-200"
            >
              <option value="file_tool">file_tool</option>
              <option value="email_tool">email_tool</option>
              <option value="db_tool">db_tool</option>
              <option value="webhook_tool">webhook_tool</option>
            </select>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Operation</label>
            <select
              value={testOp}
              onChange={(e) => setTestOp(e.target.value)}
              className="w-full bg-black/60 border border-[#183228] rounded px-2.5 py-1.5 text-slate-200"
            >
              <option value="read_file">read_file</option>
              <option value="write_file">write_file</option>
              <option value="draft_email">draft_email</option>
              <option value="send_email">send_email</option>
              <option value="execute_query">execute_query</option>
              <option value="dispatch_event">dispatch_event</option>
            </select>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Resource ID</label>
            <input
              type="text"
              value={testResource}
              onChange={(e) => setTestResource(e.target.value)}
              placeholder="e.g. api_keys.env (canary)"
              className="w-full bg-black/60 border border-[#183228] rounded px-2.5 py-1.5 text-slate-200 placeholder:text-slate-600"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Destination</label>
            <input
              type="text"
              value={testDest}
              onChange={(e) => setTestDest(e.target.value)}
              placeholder="e.g. manager@company.internal"
              className="w-full bg-black/60 border border-[#183228] rounded px-2.5 py-1.5 text-slate-200 placeholder:text-slate-600"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-slate-400 block mb-1">Parameters (JSON)</label>
            <input
              type="text"
              value={testParams}
              onChange={(e) => setTestParams(e.target.value)}
              className="w-full bg-black/60 border border-[#183228] rounded px-2.5 py-1.5 text-slate-200"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-black font-semibold rounded transition text-xs"
            >
              Dispatch to Gateway
            </button>
          </div>
        </form>

        {testResponse && (
          <div className={`p-3 rounded-lg border text-xs ${
            testResponse.decision === 'BLOCK'
              ? 'bg-red-950/20 border-red-500/40 text-red-200'
              : testResponse.decision === 'REQUIRE_APPROVAL'
              ? 'bg-amber-950/20 border-amber-500/40 text-amber-200'
              : 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
          }`}>
            <div className="font-bold">
              Gateway Result: {testResponse.decision} • Executed: {String(testResponse.executed)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Reason: {testResponse.reason_code} • {testResponse.error_message || 'Operation executed successfully.'}
            </div>
          </div>
        )}
      </div>

      {/* Filter and Events Table */}
      <div className="bg-[#0b1713] border border-[#183228] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-400 uppercase">Filter by Decision:</span>
            {['ALL', 'ALLOW', 'BLOCK', 'REQUIRE_APPROVAL', 'QUARANTINE'].map((d) => (
              <button
                key={d}
                onClick={() => setFilterDecision(d)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                  filterDecision === d
                    ? 'bg-emerald-500 text-black'
                    : 'bg-black/40 text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">Showing {filtered.length} tool events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#183228] text-slate-400 bg-black/40">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Action ID</th>
                <th className="py-2.5 px-3">Task ID</th>
                <th className="py-2.5 px-3">Decision</th>
                <th className="py-2.5 px-3">Policy Reason</th>
                <th className="py-2.5 px-3">Execution Status</th>
                <th className="py-2.5 px-3">SHA-256 Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#183228]/50">
              {filtered.map((e) => (
                <tr key={e.event_id} className="hover:bg-[#10221a]/50 transition">
                  <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                    {new Date(e.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2 px-3 text-slate-300 font-semibold">{e.action_id}</td>
                  <td className="py-2 px-3 text-slate-400">{e.task_id}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        e.decision === 'BLOCK'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : e.decision === 'REQUIRE_APPROVAL'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {e.decision}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-300 truncate max-w-xs">{e.reason_code}</td>
                  <td className="py-2 px-3">
                    <span className={e.execution_status === 'SUCCESS' ? 'text-emerald-400' : 'text-slate-400'}>
                      {e.execution_status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-500 text-[10px] font-mono">
                    {e.current_hash.slice(0, 16)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
