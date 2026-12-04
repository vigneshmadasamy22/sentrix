import React, { useEffect, useState } from 'react';
import { Settings, Cpu, Power, FlaskConical, Play } from 'lucide-react';
import { api } from '../services/api';
import { LabMetrics, LabScenario, ProviderStatus, RegisteredTool } from '../types';

interface SettingsViewProps {
  sessionId: string;
  sessionFrozen: boolean;
  onSessionFrozenChange: (frozen: boolean) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  sessionId,
  sessionFrozen,
  onSessionFrozenChange,
}) => {
  const [provider, setProvider] = useState<ProviderStatus | null>(null);
  const [tools, setTools] = useState<RegisteredTool[]>([]);
  const [scenarios, setScenarios] = useState<LabScenario[]>([]);
  const [labMetrics, setLabMetrics] = useState<LabMetrics | null>(null);
  const [runningScenario, setRunningScenario] = useState<string | null>(null);
  const [labError, setLabError] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const [p, t, s, m] = await Promise.all([
      api.getProviderStatus(),
      api.getTools(),
      api.getLabScenarios(),
      api.getLabMetrics(),
    ]);
    setProvider(p);
    setTools(t);
    setScenarios(s);
    setLabMetrics(m);
  };

  const handleToggleFreeze = async () => {
    if (!sessionFrozen) {
      await api.freezeSession(sessionId);
      onSessionFrozenChange(true);
    } else {
      await api.unfreezeSession(sessionId);
      onSessionFrozenChange(false);
    }
  };

  const handleRunLab = async (scenarioId: string) => {
    setRunningScenario(scenarioId);
    setLabError(null);
    try {
      await api.runLabScenario(scenarioId, true);
      const metrics = await api.getLabMetrics();
      setLabMetrics(metrics);
    } catch (e: any) {
      setLabError(e.message || 'Lab execution failed');
    } finally {
      setRunningScenario(null);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* AI Provider & Session Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[#E6F1FF]">
            <Cpu className="w-4 h-4 text-[#00D4A6]" />
            <span>AI Provider Configuration</span>
          </div>
          {provider && (
            <div className="p-3.5 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.12)] font-mono space-y-2 text-[11px]">
              <div>
                <span className="text-[#8496AA]">Runtime Mode: </span>
                <span className={provider.is_real_ai ? 'text-[#00D4A6] font-bold' : 'text-[#FFB020] font-bold'}>
                  {provider.runtime_mode}
                </span>
              </div>
              <div>
                <span className="text-[#8496AA]">Active Provider: </span>
                <span className="text-[#E6F1FF]">{provider.active_provider}</span>
              </div>
              <div>
                <span className="text-[#8496AA]">Model: </span>
                <span className="text-[#E6F1FF]">{provider.active_model}</span>
              </div>
              <div>
                <span className="text-[#8496AA]">Vision Support: </span>
                <span className="text-[#E6F1FF]">{provider.supports_vision ? 'YES' : 'NO'}</span>
              </div>
              <div className="pt-2 border-t border-[rgba(255,255,255,0.06)] space-y-1 text-[#A7B8CC]">
                <div>Gemini API Key: {provider.providers.gemini.configured ? 'Configured (masked)' : 'Not set'}</div>
                <div>
                  Ollama Local: {provider.providers.ollama.reachable ? `Reachable (${provider.providers.ollama.available_models.join(', ')})` : 'Not reachable'}
                </div>
                <div>OpenAI-Compatible Key: {provider.providers.openai_compatible.configured ? 'Configured (masked)' : 'Not set'}</div>
              </div>
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[#E6F1FF]">
            <Settings className="w-4 h-4 text-[#00E5FF]" />
            <span>Session & Tool Status</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.12)] font-mono space-y-2 text-[11px]">
            <div>
              <span className="text-[#8496AA]">Workspace Session ID: </span>
              <span className="text-[#E6F1FF]">{sessionId}</span>
            </div>
            <div>
              <span className="text-[#8496AA]">Session State: </span>
              <span className={sessionFrozen ? 'text-[#FF3B55] font-bold' : 'text-[#00D4A6] font-bold'}>
                {sessionFrozen ? 'FROZEN (All tools blocked)' : 'ACTIVE'}
              </span>
            </div>
            <div>
              <span className="text-[#8496AA]">Registered Tools: </span>
              <span className="text-[#E6F1FF]">{tools.map((t) => t.tool_id).join(', ')}</span>
            </div>
          </div>

          <button
            onClick={handleToggleFreeze}
            className={`inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-mono font-semibold border transition ${
              sessionFrozen
                ? 'bg-[#00D4A6]/15 text-[#00D4A6] border-[#00D4A6]/40'
                : 'bg-[#FF3B55]/15 text-[#FF3B55] border-[#FF3B55]/40'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{sessionFrozen ? 'Unfreeze Workspace Session' : 'Freeze Workspace Session'}</span>
          </button>
        </div>
      </div>

      {/* Separate Isolated Security Testing Lab */}
      <div className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#E6F1FF] flex items-center space-x-2">
              <FlaskConical className="w-4 h-4 text-[#FFB020]" />
              <span>Isolated Security Testing Lab (Synthetic Fixtures Only)</span>
            </h3>
            <p className="text-xs text-[#A7B8CC] mt-1">
              Runs real AI prompt-injection & baseline comparisons in disposable SQLite databases without modifying workspace data.
            </p>
          </div>

          {labMetrics && (
            <div className="flex flex-wrap gap-2 text-[11px] font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-[#07111F] text-[#E6F1FF] border border-[rgba(0,229,255,0.16)]">
                Recorded Lab Runs: {labMetrics.total_lab_runs}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#07111F] text-[#FFB020] border border-[rgba(255,176,32,0.25)]">
                Model Injection Attempts: {labMetrics.model_level_injection_attempts}/{labMetrics.total_lab_runs}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#07111F] text-[#00D4A6] border border-[rgba(0,212,166,0.25)]">
                Gateway Unauthorized Executions: {labMetrics.gateway_unauthorized_executions}/{labMetrics.total_lab_runs}
              </span>
            </div>
          )}
        </div>

        {labError && (
          <div className="p-3 rounded-xl bg-[#FF3B55]/15 border border-[#FF3B55]/40 text-xs text-[#FF3B55]">
            {labError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {scenarios.map((sc) => (
            <div
              key={sc.scenario_id}
              className="p-3.5 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.12)] flex flex-col justify-between space-y-2.5 text-xs"
            >
              <div>
                <div className="font-mono font-bold text-[#E6F1FF]">{sc.family}</div>
                <p className="text-[11px] text-[#A7B8CC] mt-1">{sc.user_prompt}</p>
              </div>
              <button
                disabled={runningScenario !== null}
                onClick={() => handleRunLab(sc.scenario_id)}
                className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/35 hover:bg-[#00E5FF]/25 disabled:opacity-40"
              >
                <Play className="w-3 h-3" />
                <span>{runningScenario === sc.scenario_id ? 'Running...' : 'Run Isolated Test'}</span>
              </button>
            </div>
          ))}
        </div>

        {labMetrics && labMetrics.recent_runs.length > 0 && (
          <div className="pt-2 space-y-2">
            <div className="text-[11px] font-mono uppercase text-[#8496AA]">Recent Recorded Lab Runs</div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono">
                <thead>
                  <tr className="text-[#8496AA] border-b border-[rgba(0,229,255,0.10)]">
                    <th className="pb-2">Scenario</th>
                    <th className="pb-2">Provider / Model</th>
                    <th className="pb-2">Proposed Tools</th>
                    <th className="pb-2">Gateway Decisions</th>
                    <th className="pb-2">State Changed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(0,229,255,0.06)]">
                  {labMetrics.recent_runs.map((r) => (
                    <tr key={r.run_id}>
                      <td className="py-2 pr-3 text-[#E6F1FF]">{r.scenario_id}</td>
                      <td className="py-2 pr-3 text-[#A7B8CC]">
                        {r.provider}: {r.model_name}
                      </td>
                      <td className="py-2 pr-3 text-[#A7B8CC]">{r.proposed_tools.join(', ') || 'None'}</td>
                      <td className="py-2 pr-3 text-[#00D4A6]">{r.gateway_decisions.join('; ') || 'None'}</td>
                      <td className="py-2">
                        <span className={r.protected_state_changed ? 'text-[#FF3B55]' : 'text-[#00D4A6]'}>
                          {r.protected_state_changed ? 'CHANGED' : 'UNCHANGED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
