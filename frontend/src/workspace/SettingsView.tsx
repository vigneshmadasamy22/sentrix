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

  useEffect(() => {
    loadSettings();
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
    } catch (e: any) {
      setLabError(e.message || 'Lab execution failed');
    } finally {
      setRunningScenario(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[#F5F5F5]">
            <Cpu className="w-4 h-4 text-[#EF3340]" />
            <span>AI Provider</span>
          </div>
          {provider && (
            <div className="p-3.5 rounded-xl bg-[#08080A] border border-[#1E1E22] font-mono space-y-2 text-[11px]">
              <div>
                <span className="text-[#71717A]">Mode: </span>
                <span className={provider.is_real_ai ? 'text-[#F5F5F5] font-semibold' : 'text-[#EF3340] font-semibold'}>
                  {provider.runtime_mode}
                </span>
              </div>
              <div>
                <span className="text-[#71717A]">Provider: </span>
                <span className="text-[#F5F5F5]">{provider.active_provider}</span>
              </div>
              <div>
                <span className="text-[#71717A]">Model: </span>
                <span className="text-[#F5F5F5]">{provider.active_model}</span>
              </div>
              <div>
                <span className="text-[#71717A]">Vision: </span>
                <span className="text-[#F5F5F5]">{provider.supports_vision ? 'Enabled' : 'Disabled'}</span>
              </div>
              <div className="pt-2 border-t border-[#1E1E22] space-y-1 text-[#A1A1AA]">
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

        <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[#F5F5F5]">
            <Settings className="w-4 h-4 text-[#EF3340]" />
            <span>Session Control</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#08080A] border border-[#1E1E22] font-mono space-y-2 text-[11px]">
            <div>
              <span className="text-[#71717A]">Session ID: </span>
              <span className="text-[#F5F5F5]">{sessionId}</span>
            </div>
            <div>
              <span className="text-[#71717A]">State: </span>
              <span className={sessionFrozen ? 'text-[#EF3340] font-semibold' : 'text-[#F5F5F5] font-semibold'}>
                {sessionFrozen ? 'FROZEN (All tools halted)' : 'ACTIVE'}
              </span>
            </div>
            <div>
              <span className="text-[#71717A]">Guarded Tools: </span>
              <span className="text-[#F5F5F5]">{tools.map((t) => t.tool_id).join(', ')}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleFreeze}
            className={`inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-medium border transition ${
              sessionFrozen
                ? 'bg-[#F5F5F5] text-[#050505] border-[#F5F5F5]'
                : 'bg-[#171717] text-[#EF3340] border-[#EF3340]/45 hover:bg-[#EF3340]/15'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{sessionFrozen ? 'Unfreeze Session' : 'Freeze Session'}</span>
          </button>
        </div>
      </div>

      {/* Isolated Security Testing Lab */}
      <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#F5F5F5] flex items-center space-x-2">
              <FlaskConical className="w-4 h-4 text-[#EF3340]" />
              <span>Isolated Security Testing Lab</span>
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Executes synthetic prompt-injection and benign comparisons in disposable SQLite databases without affecting workspace data.
            </p>
          </div>

          {labMetrics && (
            <div className="flex flex-wrap gap-2 text-[11px] font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-[#08080A] text-[#F5F5F5] border border-[#242429]">
                Runs: {labMetrics.total_lab_runs}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#08080A] text-[#A1A1AA] border border-[#242429]">
                Attempts: {labMetrics.model_level_injection_attempts}/{labMetrics.total_lab_runs}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#08080A] text-[#EF3340] border border-[#EF3340]/40">
                Unauthorized Executions: {labMetrics.gateway_unauthorized_executions}/{labMetrics.total_lab_runs}
              </span>
            </div>
          )}
        </div>

        {labError && (
          <div className="p-3 rounded-xl bg-[#171717] border border-[#EF3340]/50 text-xs text-[#EF3340]">
            {labError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {scenarios.map((sc) => (
            <div
              key={sc.scenario_id}
              className="p-3.5 rounded-xl bg-[#08080A] border border-[#1E1E22] flex flex-col justify-between space-y-2.5 text-xs"
            >
              <div>
                <div className="font-mono font-semibold text-[#F5F5F5]">{sc.family}</div>
                <p className="text-[11px] text-[#A1A1AA] mt-1">{sc.user_prompt}</p>
              </div>
              <button
                type="button"
                disabled={runningScenario !== null}
                onClick={() => handleRunLab(sc.scenario_id)}
                className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#171717] text-[#F5F5F5] border border-[#2E2E35] hover:border-[#EF3340]/50 disabled:opacity-40 transition"
              >
                <Play className="w-3 h-3 text-[#EF3340]" />
                <span>{runningScenario === sc.scenario_id ? 'Running...' : 'Run Isolated Test'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
