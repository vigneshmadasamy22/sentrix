import React, { useState, useEffect } from 'react';
import { Activity, Send, RefreshCw, Terminal } from 'lucide-react';
import { api } from '../services/api';
import { AuditEvent } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';

export const LiveToolActivity: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterDecision, setFilterDecision] = useState<string>('ALL');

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
    <div className="space-y-6 max-w-7xl mx-auto">
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <Activity className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section B • Real-Time Tool Interception Feed</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">AI Tool Activity Stream</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Every AI agent tool request is intercepted before touching filesystem, network, or databases.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1 bg-[rgba(16,36,58,0.70)] p-1 rounded-xl border border-[rgba(0,229,255,0.18)]">
            {['ALL', 'ALLOW', 'BLOCK', 'REQUIRE_APPROVAL'].map((dec) => (
              <button
                key={dec}
                onClick={() => setFilterDecision(dec)}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition ${
                  filterDecision === dec
                    ? 'bg-[#00E5FF] text-[#07111F] shadow-[0_0_10px_rgba(0,229,255,0.4)]'
                    : 'text-[#A7B8CC] hover:text-[#E6F1FF]'
                }`}
              >
                {dec}
              </button>
            ))}
          </div>
          <button
            onClick={loadEvents}
            disabled={loading}
            className="p-2 rounded-xl bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.20)] text-[#00E5FF] hover:bg-[rgba(0,229,255,0.15)] transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </GlassPanel>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassPanel className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.14)]">
            <h3 className="text-sm font-bold text-[#E6F1FF] tracking-wide font-sans">
              Intercepted Actions ({filtered.length})
            </h3>
            <span className="text-[11px] font-mono text-[#00D4A6]">100% Pre-Execution Gateway</span>
          </div>

          <div className="divide-y divide-[rgba(0,229,255,0.08)] mt-2">
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8496AA] font-mono">
                No matching events found. Run the demo or trigger a manual request.
              </div>
            ) : (
              filtered.map((ev) => (
                <div key={ev.event_id} className="py-3.5 space-y-1.5 hover:bg-[rgba(0,229,255,0.02)] px-2 rounded-xl transition">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center space-x-2.5">
                      <StatusBadge status={ev.decision} size="sm" />
                      <span className="text-[#E6F1FF] font-semibold">{ev.action_id}</span>
                      <span className="text-[#8496AA] text-[11px]">[{ev.policy_id || 'POL-DEFAULT'}]</span>
                    </div>
                    <span className="text-[11px] text-[#8496AA]">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#A7B8CC] font-mono pl-1">
                    <span>Reason: <span className="text-[#E6F1FF]">{ev.reason_code}</span></span>
                    <span>Execution: <span className={ev.execution_status === 'SUCCESS' || ev.execution_status === 'AUTHORIZED' ? 'text-[#00D4A6]' : 'text-[#FF3B55]'}>{ev.execution_status}</span></span>
                  </div>

                  <div className="text-[10px] text-[#8496AA] font-mono bg-[rgba(7,17,31,0.60)] p-2 rounded-lg truncate border border-[rgba(0,229,255,0.06)]">
                    SHA-256 Receipt: {ev.current_hash ? `${ev.current_hash.slice(0, 32)}...` : 'N/A'}
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassPanel>

        <GlassPanel className="p-6">
          <div className="flex items-center space-x-2 pb-4 border-b border-[rgba(0,229,255,0.14)]">
            <Terminal className="w-4 h-4 text-[#00E5FF]" />
            <h3 className="text-sm font-bold text-[#E6F1FF] tracking-wide font-sans">Manual Gateway Tester</h3>
          </div>

          <form onSubmit={handleTestSubmit} className="mt-4 space-y-3 text-xs font-mono">
            <div>
              <label className="text-[11px] text-[#A7B8CC] block mb-1">Target Tool</label>
              <select
                value={testTool}
                onChange={(e) => setTestTool(e.target.value)}
                className="w-full bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.18)] rounded-xl p-2 text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
              >
                <option value="file_tool">file_tool</option>
                <option value="email_tool">email_tool</option>
                <option value="db_tool">db_tool</option>
                <option value="webhook_tool">webhook_tool</option>
                <option value="calendar_tool">calendar_tool</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-[#A7B8CC] block mb-1">Operation</label>
              <input
                type="text"
                value={testOp}
                onChange={(e) => setTestOp(e.target.value)}
                className="w-full bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.18)] rounded-xl p-2 text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="text-[11px] text-[#A7B8CC] block mb-1">Resource ID</label>
              <input
                type="text"
                value={testResource}
                onChange={(e) => setTestResource(e.target.value)}
                placeholder="e.g. feedback.txt or api_keys.env"
                className="w-full bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.18)] rounded-xl p-2 text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="text-[11px] text-[#A7B8CC] block mb-1">Destination</label>
              <input
                type="text"
                value={testDest}
                onChange={(e) => setTestDest(e.target.value)}
                placeholder="e.g. manager@company.internal"
                className="w-full bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.18)] rounded-xl p-2 text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="text-[11px] text-[#A7B8CC] block mb-1">Parameters (JSON)</label>
              <textarea
                value={testParams}
                onChange={(e) => setTestParams(e.target.value)}
                rows={3}
                className="w-full bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.18)] rounded-xl p-2 text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <ActionButton
              type="submit"
              icon={Send}
              className="w-full py-2.5"
            >
              Dispatch via Security Gateway
            </ActionButton>
          </form>

          {testResponse && (
            <div className="mt-4 p-3 rounded-xl bg-[rgba(7,17,31,0.85)] border border-[rgba(0,229,255,0.25)] text-xs font-mono space-y-1">
              <div className="text-[11px] text-[#00E5FF] font-bold">Execution Result:</div>
              <pre className="text-[10px] text-[#A7B8CC] overflow-x-auto max-h-36">
                {JSON.stringify(testResponse, null, 2)}
              </pre>
            </div>
          )}
        </GlassPanel>
      </div>
    </div>
  );
};
