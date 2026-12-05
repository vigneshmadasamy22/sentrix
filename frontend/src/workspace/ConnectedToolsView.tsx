import React, { useEffect, useState } from 'react';
import { Wrench, ShieldCheck, ShieldOff, Lock, Database } from 'lucide-react';
import { api } from '../services/api';
import { getErrorMessage, RegisteredTool } from '../types';

function classifyToolStatus(tool: RegisteredTool): {
  label: string;
  detail: string;
  isWarning: boolean;
} {
  if (tool.quarantined) {
    return {
      label: 'Quarantined (Unavailable)',
      detail: tool.quarantine_reason || 'Blocked by operator quarantine policy',
      isWarning: true,
    };
  }
  if (!tool.enabled) {
    return {
      label: 'Configured (Disabled)',
      detail: 'Registered in gateway but currently disabled',
      isWarning: true,
    };
  }
  if (tool.tool_id === 'email_tool') {
    return {
      label: 'Sandbox-Only Integration',
      detail: 'Local SQLite draft & SENT_SANDBOX store only (not connected to live Gmail/SMTP); send_email requires human approval',
      isWarning: false,
    };
  }
  if (tool.required_auth_level && tool.required_auth_level !== 'STANDARD') {
    return {
      label: `Connected · ${tool.required_auth_level} Auth Required`,
      detail: 'Requires task permission & elevated gateway authorization',
      isWarning: false,
    };
  }
  if (tool.tool_id === 'webhook_tool' || tool.tool_id === 'db_tool') {
    return {
      label: 'Configured · Gateway Sandbox',
      detail: 'Enforced through gateway adapter; requires explicit task contract scope',
      isWarning: false,
    };
  }
  return {
    label: 'Connected',
    detail: 'Live local protected adapter enforced by Security Gateway',
    isWarning: false,
  };
}

export const ConnectedToolsView: React.FC = () => {
  const [tools, setTools] = useState<RegisteredTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTools = async () => {
    setLoading(true);
    try {
      const data = await api.getTools();
      setTools(data);
    } catch (e: unknown) {
      setErrorMsg(getErrorMessage(e, 'Failed to load tools'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const data = await api.getTools();
        if (active) setTools(data);
      } catch (e: unknown) {
        if (active) setErrorMsg(getErrorMessage(e, 'Failed to load tools'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchInitial();
    return () => {
      active = false;
    };
  }, []);

  const toggleQuarantine = async (tool: RegisteredTool) => {
    try {
      if (tool.quarantined) {
        await api.releaseTool(tool.tool_id);
      } else {
        await api.quarantineTool(tool.tool_id, 'Quarantined via Connected Tools');
      }
      await loadTools();
    } catch (e: unknown) {
      setErrorMsg(getErrorMessage(e, 'Failed to update tool quarantine state'));
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto panel-enter">
      <div className="glass-panel rounded-[26px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-2xl bg-[rgba(255,48,76,0.14)] border border-[#FF304C]/50 flex items-center justify-center">
            <Wrench className="w-4 h-4 text-[#FF304C]" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#F8F8FA]">Connected Tools</h2>
            <p className="text-xs text-[#A7A7B5] mt-0.5">
              Live registry reported by the backend Security Gateway. Every call still requires a valid Task Contract & execution ticket.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-[11px] text-[#A7A7B5] font-mono px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/15">
          <Database className="w-3.5 h-3.5 text-[#FF304C]" />
          <span>{tools.length} registered</span>
        </div>
      </div>

      {errorMsg && (
        <div className="glass-panel-red p-3.5 rounded-2xl text-xs text-[#FFD6DC]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="text-xs text-[#A7A7B5] py-12 text-center">Loading backend tools...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tools.map((t) => {
            const status = classifyToolStatus(t);
            return (
              <div
                key={t.tool_id}
                className="glass-panel p-5 rounded-[24px] hover:border-white/25 transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#F8F8FA]">{t.name}</div>
                      <div className="text-[11px] font-mono text-[#8A8A9A] mt-0.5">
                        {t.tool_id} · v{t.version}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${
                        status.isWarning
                          ? 'bg-[rgba(255,48,76,0.16)] text-[#FF8C9A] border-[#FF304C]/55'
                          : 'bg-white/[0.06] text-[#F8F8FA] border-white/15'
                      }`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <p className="text-xs text-[#A7A7B5] leading-relaxed">{status.detail}</p>

                  {t.manifest?.description && (
                    <p className="text-xs text-[#8A8A9A]">{t.manifest.description}</p>
                  )}

                  <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5 text-[11px] font-mono">
                    <div className="text-[#A7A7B5]">
                      Operations:{' '}
                      <span className="text-[#F8F8FA]">{t.permitted_operations.join(', ')}</span>
                    </div>
                    <div className="text-[#A7A7B5] flex items-center space-x-1.5">
                      <Lock className="w-3 h-3 text-[#FF304C] shrink-0" />
                      <span>Auth Level: {t.required_auth_level}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => toggleQuarantine(t)}
                    className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                      t.quarantined
                        ? 'bg-[#F8F8FA] text-[#050509] border-[#F8F8FA] hover:bg-white'
                        : 'bg-[rgba(255,48,76,0.14)] text-[#FF8C9A] border-[#FF304C]/45 hover:bg-[rgba(255,48,76,0.24)]'
                    }`}
                  >
                    {t.quarantined ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldOff className="w-3.5 h-3.5" />
                    )}
                    <span>{t.quarantined ? 'Release Quarantine' : 'Quarantine Tool'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
