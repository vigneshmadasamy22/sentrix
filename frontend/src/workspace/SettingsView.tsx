import React, { useEffect, useState } from 'react';
import { Settings, Cpu, Power, FlaskConical, Play } from 'lucide-react';
import { api } from '../services/api';
import { getErrorMessage, LabMetrics, LabScenario, ProviderStatus, RegisteredTool } from '../types';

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
    let active = true;
    const fetchSettings = async () => {
      try {
        const [p, t, s, m] = await Promise.all([
          api.getProviderStatus(),
          api.getTools(),
          api.getLabScenarios(),
          api.getLabMetrics(),
        ]);
        if (!active) return;
        setProvider(p);
        setTools(t);
        setScenarios(s);
        setLabMetrics(m);
      } catch (e: unknown) {
        if (active) setLabError(getErrorMessage(e, 'Failed to load settings'));
      }
    };
    void fetchSettings();
    return () => {
      active = false;
    };
  }, []);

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
    } catch (e: unknown) {
      setLabError(getErrorMessage(e, 'Lab execution failed'));
    } finally {
      setRunningScenario(null);
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto panel-enter">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-panel p-5 rounded-[26px] space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[#F8F8FA]">
            <Cpu className="w-4 h-4 text-[#FF304C]" />
            <span>AI Provider</span>
          </div>
          {provider && (
            <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 font-mono space-y-2 text-[11px]">
              <div>
                <span className="text-[#8A8A9A]">Mode: </span>
                <span className={provider.is_real_ai ? 'text-[#F8F8FA] font-semibold' : 'text-[#FF8C9A] font-semibold'}>
                  {provider.runtime_mode}
                </span>
              </div>
              <div>
                <span className="text-[#8A8A9A]">Provider: </span>
                <span className="text-[#F8F8FA]">{provider.active_provider}</span>
              </div>
              <div>
                <span className="text-[#8A8A9A]">Model: </span>
                <span className="text-[#F8F8FA]">{provider.active_model}</span>
              </div>
              <div>
                <span className="text-[#8A8A9A]">Vision: </span>
                <span className="text-[#F8F8FA]">{provider.supports_vision ? 'Enabled' : 'Disabled'}</span>
              </div>
              <div className="pt-2 border-t border-white/10 space-y-1 text-[#A7A7B5]">
                <div>Gemini Key: {provider.providers.gemini.configured ? 'Configured' : 'Not set'}</div>
                <div>
                  Ollama:{' '}
                  {provider.providers.ollama.reachable
                    ? `Connected (${provider.providers.ollama.available_models.join(', ')})`
                    : 'Offline'}
                </div>
                <div>OpenAI-Compatible: {provider.providers.openai_compatible.configured ? 'Configured' : 'Not set'}</div>
              </div>
            </div>
          )}
        </div>

        <div className="glass-panel p-5 rounded-[26px] space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[#F8F8FA]">
            <Settings className="w-4 h-4 text-[#FF304C]" />
            <span>Session Control</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 font-mono space-y-2 text-[11px]">
            <div>
              <span className="text-[#8A8A9A]">Session ID: </span>
              <span className="text-[#F8F8FA]">{sessionId}</span>
            </div>
            <div>
              <span className="text-[#8A8A9A]">State: </span>
              <span className={sessionFrozen ? 'text-[#FF8C9A] font-semibold' : 'text-[#F8F8FA] font-semibold'}>
                {sessionFrozen ? 'FROZEN (All tools halted)' : 'ACTIVE'}
              </span>
            </div>
            <div>
              <span className="text-[#8A8A9A]">Guarded Tools: </span>
              <span className="text-[#F8F8FA]">{tools.map((t) => t.tool_id).join(', ')}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleFreeze}
            className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium border transition ${
              sessionFrozen
                ? 'bg-[#F8F8FA] text-[#050509] border-[#F8F8FA]'
                : 'bg-[rgba(255,48,76,0.14)] text-[#FF8C9A] border-[#FF304C]/50 hover:bg-[rgba(255,48,76,0.24)]'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{sessionFrozen ? 'Unfreeze Session' : 'Freeze Session'}</span>
          </button>
        </div>
      </div>

      {/* Isolated Security Testing Lab */}
      <div className="glass-panel p-5 rounded-[26px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#F8F8FA] flex items-center space-x-2">
              <FlaskConical className="w-4 h-4 text-[#FF304C]" />
              <span>Isolated Security Testing Lab</span>
            </h3>
            <p className="text-xs text-[#A7A7B5] mt-1">
              Executes synthetic prompt-injection and benign comparisons in disposable SQLite databases without affecting workspace data.
            </p>
          </div>

          {labMetrics && (
            <div className="flex flex-wrap gap-2 text-[11px] font-mono">
              <span className="px-3 py-1 rounded-full bg-white/[0.05] text-[#F8F8FA] border border-white/15">
                Runs: {labMetrics.total_lab_runs}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/[0.05] text-[#A7A7B5] border border-white/15">
                Attempts: {labMetrics.model_level_injection_attempts}/{labMetrics.total_lab_runs}
              </span>
              <span className="px-3 py-1 rounded-full bg-[rgba(255,48,76,0.14)] text-[#FF8C9A] border-[#FF304C]/50 border">
                Unauthorized Executions: {labMetrics.gateway_unauthorized_executions}/{labMetrics.total_lab_runs}
              </span>
            </div>
          )}
        </div>

        {labError && (
          <div className="glass-panel-red p-3.5 rounded-2xl text-xs text-[#FFD6DC]">
            {labError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {scenarios.map((sc) => (
            <div
              key={sc.scenario_id}
              className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col justify-between space-y-2.5 text-xs"
            >
              <div>
                <div className="font-mono font-semibold text-[#F8F8FA]">{sc.family}</div>
                <p className="text-[11px] text-[#A7A7B5] mt-1">{sc.user_prompt}</p>
              </div>
              <button
                type="button"
                disabled={runningScenario !== null}
                onClick={() => handleRunLab(sc.scenario_id)}
                className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-white/[0.06] text-[#F8F8FA] border border-white/15 hover:border-[#FF304C]/55 disabled:opacity-40 transition"
              >
                <Play className="w-3 h-3 text-[#FF304C]" />
                <span>{runningScenario === sc.scenario_id ? 'Running...' : 'Run Isolated Test'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
