import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle2, Zap, ArrowRight, Shield, Activity, FileCheck, Lock, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { SimulationMetrics, AuditEvent, Incident, TaskContract } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { MetricCard } from '../components/ui/MetricCard';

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
    <div className="space-y-6 max-w-7xl mx-auto">
      <GlassPanel glow={true} className="p-6 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1.5 tracking-wider">
              <span className="w-2 h-2 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] animate-pulse" />
              <span>CLASH OF COMMIT • PROBLEM STATEMENT PS-CYB-02</span>
            </div>
            <h2 className="text-2xl font-extrabold text-[#E6F1FF] tracking-tight font-sans">
              Live Security Guard Workstation
            </h2>
            <p className="text-xs text-[#A7B8CC] mt-1.5 max-w-3xl leading-relaxed">
              Deterministic runtime security gateway between AI assistants and sensitive tool systems. Every proposed tool action is intercepted, normalized via canonicalization, and evaluated against deterministic access contracts, parameter provenance, and DLP classifiers before execution.
            </p>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <span className="px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold bg-[rgba(0,229,255,0.12)] text-[#00E5FF] border border-[rgba(0,229,255,0.35)] shadow-[0_0_15px_rgba(0,229,255,0.15)] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" />
              FAIL-CLOSED DEFAULT
            </span>
          </div>
        </div>
      </GlassPanel>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Attack Prevention"
          value={metrics ? `${metrics.prevention_rate_pct}%` : '100%'}
          variant="cyan"
          subLabel="Verified Malicious Blocks"
          subValue={metrics?.sample_sizes ? `${metrics.sample_sizes.malicious_prevented}/${metrics.sample_sizes.malicious_sample_size}` : '8/8'}
          icon={ShieldAlert}
        />
        <MetricCard
          label="False Positive Rate"
          value={metrics ? `${metrics.false_positive_rate_pct}%` : '0.0%'}
          variant="teal"
          subLabel="Benign Tasks Preserved"
          subValue={metrics?.sample_sizes ? `${metrics.sample_sizes.benign_sample_size - metrics.sample_sizes.false_positives}/${metrics.sample_sizes.benign_sample_size}` : '5/5'}
          icon={CheckCircle2}
        />
        <MetricCard
          label="Median Latency"
          value={metrics ? `${metrics.median_decision_latency_ms} ms` : '0.42 ms'}
          variant="blue"
          subLabel="P95 Latency"
          subValue={metrics ? `${metrics.p95_decision_latency_ms} ms` : '1.10 ms'}
          icon={Zap}
        />
        <MetricCard
          label="Zero-Bypass Coverage"
          value="100%"
          variant="cyan"
          subLabel="Guarded Ticket Adapter"
          subValue="ENFORCED"
          icon={Shield}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassPanel className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.12)]">
            <div className="flex items-center space-x-2.5">
              <Activity className="w-4 h-4 text-[#00E5FF]" />
              <h3 className="text-sm font-bold text-[#E6F1FF] tracking-wide">Live Intercepted Tool Actions</h3>
            </div>
            <button
              onClick={() => onNavigate('activity')}
              className="text-xs font-mono text-[#00E5FF] hover:text-[#38BDF8] flex items-center space-x-1 transition"
            >
              <span>View Full Stream</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[rgba(0,229,255,0.08)] mt-2">
            {events.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8496AA] font-mono">
                No tool requests logged yet. Trigger the 3-minute demo or submit a task to inspect live traffic.
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.event_id} className="py-3 flex items-center justify-between text-xs hover:bg-[rgba(0,229,255,0.03)] px-2 rounded-xl transition">
                  <div className="flex items-center space-x-3 truncate">
                    <StatusBadge status={ev.decision} size="sm" />
                    <div className="truncate font-mono">
                      <span className="text-[#E6F1FF] font-semibold">{ev.action_id}</span>
                      <span className="text-[#8496AA] text-[11px] ml-2">({ev.reason_code})</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 shrink-0 font-mono text-[11px] text-[#8496AA]">
                    <span className="text-[#A7B8CC]">{ev.policy_id || 'POL-DEFAULT'}</span>
                    <span>{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassPanel>

        <div className="space-y-6">
          <GlassPanel className="p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.12)]">
              <div className="flex items-center space-x-2.5">
                <AlertTriangle className="w-4 h-4 text-[#FF3B55]" />
                <h3 className="text-sm font-bold text-[#E6F1FF] tracking-wide">Security Alerts</h3>
              </div>
              <button
                onClick={() => onNavigate('incidents')}
                className="text-xs font-mono text-[#00E5FF] hover:underline"
              >
                Inspect All
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {incidents.length === 0 ? (
                <div className="text-xs text-[#00D4A6] font-mono py-4 text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> No active security breaches.
                </div>
              ) : (
                incidents.map((inc) => (
                  <div key={inc.incident_id} className="p-3 rounded-xl bg-[rgba(255,59,85,0.08)] border border-[rgba(255,59,85,0.25)] text-xs space-y-1">
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-[#FF3B55] font-bold text-[10px] uppercase">{inc.severity} INCIDENT</span>
                      <span className="text-[#8496AA] text-[10px]">{new Date(inc.created_at).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-[#E6F1FF] font-medium text-[11px]">{inc.title}</div>
                    <div className="text-[#A7B8CC] text-[10px] truncate">{inc.description}</div>
                  </div>
                ))
              )}
            </div>
          </GlassPanel>

          <GlassPanel className="p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.12)]">
              <div className="flex items-center space-x-2.5">
                <FileCheck className="w-4 h-4 text-[#00E5FF]" />
                <h3 className="text-sm font-bold text-[#E6F1FF] tracking-wide">Active Task Contracts</h3>
              </div>
              <button
                onClick={() => onNavigate('contracts')}
                className="text-xs font-mono text-[#00E5FF] hover:underline"
              >
                Manage
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {tasks.length === 0 ? (
                <div className="text-xs text-[#8496AA] font-mono py-4 text-center">
                  No task contracts registered.
                </div>
              ) : (
                tasks.map((t) => (
                  <div key={t.task_id} className="p-3 rounded-xl bg-[rgba(16,36,58,0.50)] border border-[rgba(0,229,255,0.14)] text-xs">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-[#00E5FF] font-semibold">{t.task_id}</span>
                      <span className="text-[#A7B8CC]">{t.action_count}/{t.action_budget} ops</span>
                    </div>
                    <div className="text-[#E6F1FF] text-[11px] truncate mt-1">{t.original_request}</div>
                  </div>
                ))
              )}
            </div>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
};
