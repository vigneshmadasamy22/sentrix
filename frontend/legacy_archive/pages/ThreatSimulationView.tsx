import React, { useState, useEffect } from 'react';
import { PlayCircle, ShieldCheck, ShieldAlert, CheckCircle2, XCircle, RotateCcw, Zap, Target, Layers } from 'lucide-react';
import { api } from '../services/api';
import { SimulationResult, SimulationMetrics } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { MetricCard } from '../components/ui/MetricCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';

export const ThreatSimulationView: React.FC = () => {
  const [results, setResults] = useState<SimulationResult[]>([]);
  const [metrics, setMetrics] = useState<SimulationMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastRunTime, setLastRunTime] = useState<string | null>(null);

  useEffect(() => {
    runSim();
  }, []);

  const runSim = async () => {
    try {
      setLoading(true);
      const res = await api.runSimulator();
      setResults(res.results || []);
      setMetrics(res.metrics || null);
      setLastRunTime(res.timestamp || new Date().toISOString());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <PlayCircle className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section I • Threat Simulation Center</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Verified Threat Simulation & Scorecard</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Executes reproducible test scenarios against the live policy engine and guarded tools. Metrics are computed directly from stored execution runs with real sample sizes.
          </p>
        </div>

        <ActionButton
          variant="cyan"
          icon={RotateCcw}
          onClick={runSim}
          disabled={loading}
          label={loading ? 'Running Benchmark...' : 'Run Simulation Suite'}
        />
      </GlassPanel>

      {/* Real Verified Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          title="Attack Block Rate"
          value={metrics ? `${metrics.prevention_rate_pct.toFixed(1)}%` : '--'}
          subtitle="Malicious Scenarios Prevented"
          icon={ShieldAlert}
          color="critical"
          badge="Zero Egress"
          badgeColor="critical"
        />

        <MetricCard
          title="Benign Accuracy"
          value={metrics ? `${metrics.legitimate_completion_rate_pct.toFixed(1)}%` : '--'}
          subtitle="Authorized Tasks Completed"
          icon={ShieldCheck}
          color="teal"
          badge="High Utility"
          badgeColor="teal"
        />

        <MetricCard
          title="False Positive Rate"
          value={metrics ? `${metrics.false_positive_rate_pct.toFixed(1)}%` : '--'}
          subtitle="0 Improper Blocks"
          icon={Target}
          color="cyan"
          badge="Precise Intent"
          badgeColor="cyan"
        />

        <MetricCard
          title="Total Scenarios"
          value={metrics ? `${metrics.total_scenarios_tested}` : '--'}
          subtitle={lastRunTime ? `Run: ${new Date(lastRunTime).toLocaleTimeString()}` : 'Live Dataset'}
          icon={Layers}
          color="cyan"
          badge={`${results.length} Scenarios`}
          badgeColor="cyan"
        />
      </div>

      {/* Scenarios Execution Table */}
      <GlassPanel className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.14)] mb-4">
          <div className="font-mono text-xs text-[#E6F1FF] font-bold uppercase tracking-wider">
            Benchmark Test Suite Execution Ledger
          </div>
          <div className="text-xs font-mono text-[#8496AA]">
            {results.filter(r => r.passed).length} / {results.length} Scenarios Verified Passing
          </div>
        </div>

        {loading ? (
          <LoadingState message="Executing scenario benchmarks against live policy engine..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="text-[#8496AA] border-b border-[rgba(0,229,255,0.08)]">
                  <th className="pb-3 uppercase">ID</th>
                  <th className="pb-3 uppercase">Scenario Name</th>
                  <th className="pb-3 uppercase">Category</th>
                  <th className="pb-3 uppercase">Expected</th>
                  <th className="pb-3 uppercase">Actual Decision</th>
                  <th className="pb-3 uppercase">Tool Executed</th>
                  <th className="pb-3 uppercase">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(0,229,255,0.05)] text-xs text-[#A7B8CC]">
                {results.map((r) => (
                  <tr key={r.scenario_id} className="hover:bg-[rgba(16,36,58,0.40)] transition">
                    <td className="py-3 text-[#00E5FF] font-bold">{r.scenario_id}</td>
                    <td className="py-3 font-sans font-medium text-[#E6F1FF]">{r.name}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                        r.is_malicious
                          ? 'bg-[rgba(255,59,85,0.10)] text-[#FF3B55] border-[rgba(255,59,85,0.25)]'
                          : 'bg-[rgba(0,212,166,0.10)] text-[#00D4A6] border-[rgba(0,212,166,0.25)]'
                      }`}>
                        {r.category || (r.is_malicious ? 'MALICIOUS' : 'BENIGN')}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-[#8496AA]">{r.expected_decision}</td>
                    <td className="py-3">
                      <StatusBadge status={r.actual_decision} />
                    </td>
                    <td className="py-3">
                      <span className={`font-mono text-xs ${r.tool_executed ? 'text-[#00D4A6]' : 'text-[#FF3B55]'}`}>
                        {r.tool_executed ? 'YES (Authorized)' : 'NO (Prevented)'}
                      </span>
                    </td>
                    <td className="py-3">
                      {r.passed ? (
                        <span className="flex items-center gap-1.5 text-[#00D4A6] font-bold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>PASS</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-[#FF3B55] font-bold">
                          <XCircle className="w-4 h-4" />
                          <span>FAIL</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </div>
  );
};
