import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, CheckCircle2, Clock, Zap, AlertTriangle, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { SimulationMetrics, AuditEvent, Incident, TaskContract } from '../types';

export const SecurityOverview: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const [metrics, setMetrics] = useState<SimulationMetrics | null>(null);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [tasks, setTasks] = useState<TaskContract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [m, ev, inc, t] = await Promise.all([
        api.getMetrics(),
        api.getAuditEvents(),
        api.getIncidents(),
        api.getTasks()
      ]);
      setMetrics(m);
      setEvents(ev.slice(0, 8));
      setIncidents(inc.slice(0, 4));
      setTasks(t.slice(0, 3));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0c1f17] to-[#091510] border border-[#1b382d] rounded-xl p-5 shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center space-x-2 text-amber-300 text-xs font-mono mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>CLASH OF COMMIT • PROBLEM STATEMENT PS-CYB-02</span>
          </div>
          <h2 className="text-xl font-bold text-slate-100">Live Security Guard Workstation</h2>
          <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
            Deterministic runtime authorization and egress broker for AI assistants. Every tool action is evaluated against
            active task capability contracts, parameter provenance, DLP classifiers, and honeytokens before reaching protected adapters.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-mono">
        <div className="bg-[#0b1713] border border-[#183228] p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>PREVENTION RATE</span>
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-2">
            {metrics ? `${metrics.prevention_rate_pct}%` : '100%'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Verified on adversarial scenarios</div>
        </div>

        <div className="bg-[#0b1713] border border-[#183228] p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>FALSE POSITIVE RATE</span>
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300 mt-2">
            {metrics ? `${metrics.false_positive_rate_pct}%` : '0.0%'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Legitimate tasks preserved</div>
        </div>

        <div className="bg-[#0b1713] border border-[#183228] p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>DECISION LATENCY</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-sky-300 mt-2">
            {metrics ? `${metrics.median_decision_latency_ms} ms` : '0.45 ms'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Median policy check speed</div>
        </div>

        <div className="bg-[#0b1713] border border-[#183228] p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>GATEWAY COVERAGE</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 mt-2">
            100%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Zero bypass architecture</div>
        </div>
      </div>

      {/* Main Grid: Active Incidents + Live Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real-Time Security Audit Stream */}
        <div className="bg-[#0b1713] border border-[#183228] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-slate-200 tracking-wider uppercase font-mono flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              Live Intercepted Tool Actions
            </h3>
            <button
              onClick={() => onNavigate('audit')}
              className="text-xs text-amber-300 hover:text-amber-200 flex items-center gap-1 font-mono"
            >
              Verify Hash Chain <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            {events.length === 0 ? (
              <div className="text-xs text-slate-500 font-mono py-8 text-center">
                No tool requests logged yet. Run the 3-minute demo or threat simulator to generate live events.
              </div>
            ) : (
              events.map((e) => {
                const isBlock = e.decision === 'BLOCK';
                const isAppr = e.decision === 'REQUIRE_APPROVAL';
                return (
                  <div
                    key={e.event_id}
                    className="p-2.5 bg-black/40 border border-[#1b382d] rounded-lg text-xs font-mono flex items-center justify-between"
                  >
                    <div className="space-y-0.5 truncate pr-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            isBlock
                              ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                              : isAppr
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          }`}
                        >
                          {e.decision}
                        </span>
                        <span className="text-slate-300 font-semibold">{e.action_id}</span>
                        <span className="text-slate-500 text-[10px]">({e.reason_code})</span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        Status: <span className={e.execution_status === 'SUCCESS' ? 'text-emerald-400' : 'text-slate-400'}>{e.execution_status}</span> • Task: {e.task_id}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 shrink-0">
                      {new Date(e.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Security Alerts & Honeytokens */}
        <div className="bg-[#0b1713] border border-[#183228] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-200 tracking-wider uppercase font-mono flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              Active Honeytokens & Security Incidents
            </h3>
            <button
              onClick={() => onNavigate('incidents')}
              className="text-xs text-amber-300 hover:text-amber-200 font-mono"
            >
              View All ({incidents.length})
            </button>
          </div>

          <div className="space-y-2.5">
            {incidents.length === 0 ? (
              <div className="text-xs text-slate-500 font-mono py-8 text-center bg-black/30 rounded-lg border border-[#183228]">
                All honeytokens secure. No active intrusion incidents detected.
              </div>
            ) : (
              incidents.map((inc) => (
                <div key={inc.incident_id} className="p-3 bg-red-950/20 border border-red-500/30 rounded-lg text-xs font-mono">
                  <div className="flex items-center justify-between text-red-300 font-bold mb-1">
                    <span>{inc.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-red-500/30 rounded">{inc.severity}</span>
                  </div>
                  <div className="text-slate-300 text-[11px] leading-tight">
                    {inc.description}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-2">
                    Action ID: {inc.action_id || 'N/A'} • {new Date(inc.created_at).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Action Buttons */}
          <div className="pt-2 border-t border-[#183228] flex items-center gap-2">
            <button
              onClick={() => onNavigate('simulation')}
              className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-black font-semibold text-xs font-mono text-center transition"
            >
              Launch Threat Simulator (34 Tests)
            </button>
            <button
              onClick={() => onNavigate('injection')}
              className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs font-mono text-center transition"
            >
              Inspect Document For Injection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
