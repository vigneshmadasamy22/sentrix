import React, { useEffect, useState } from 'react';
import { Wrench, ShieldCheck, ShieldOff, Lock, Database } from 'lucide-react';
import { api } from '../services/api';
import { RegisteredTool } from '../types';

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
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTools();
  }, []);

  const toggleQuarantine = async (tool: RegisteredTool) => {
    try {
      if (tool.quarantined) {
        await api.releaseTool(tool.tool_id);
      } else {
        await api.quarantineTool(tool.tool_id, 'Quarantined via Connected Tools');
      }
      await loadTools();
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F5F5F5] flex items-center space-x-2">
            <Wrench className="w-4 h-4 text-[#EF3340]" />
            <span>Connected Tools</span>
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Live registry reported by the backend Security Gateway. Every call still requires a valid Task Contract & execution ticket.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-[11px] text-[#A1A1AA] font-mono">
          <Database className="w-3.5 h-3.5 text-[#EF3340]" />
          <span>{tools.length} registered</span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#171717] border border-[#EF3340]/50 text-xs text-[#EF3340]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="text-xs text-[#A1A1AA] py-12 text-center">Loading backend tools...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tools.map((t) => {
            const status = classifyToolStatus(t);
            return (
              <div
                key={t.tool_id}
                className="p-5 rounded-2xl bg-[#101010] border border-[#242429] hover:border-[#34343B] transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#F5F5F5]">{t.name}</div>
                      <div className="text-[11px] font-mono text-[#71717A] mt-0.5">
                        {t.tool_id} · v{t.version}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${
                        status.isWarning
                          ? 'bg-[#EF3340]/15 text-[#EF3340] border-[#EF3340]/45'
                          : 'bg-[#171717] text-[#F5F5F5] border-[#2E2E35]'
                      }`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <p className="text-xs text-[#A1A1AA] leading-relaxed">{status.detail}</p>

                  {t.manifest?.description && (
                    <p className="text-xs text-[#71717A]">{t.manifest.description}</p>
                  )}

                  <div className="p-3 rounded-xl bg-[#08080A] border border-[#1E1E22] space-y-1.5 text-[11px] font-mono">
                    <div className="text-[#A1A1AA]">
                      Operations:{' '}
                      <span className="text-[#F5F5F5]">{t.permitted_operations.join(', ')}</span>
                    </div>
                    <div className="text-[#A1A1AA] flex items-center space-x-1.5">
                      <Lock className="w-3 h-3 text-[#EF3340] shrink-0" />
                      <span>Auth Level: {t.required_auth_level}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => toggleQuarantine(t)}
                    className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                      t.quarantined
                        ? 'bg-[#F5F5F5] text-[#050505] border-[#F5F5F5] hover:bg-white'
                        : 'bg-[#171717] text-[#EF3340] border-[#EF3340]/40 hover:bg-[#EF3340]/15'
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
