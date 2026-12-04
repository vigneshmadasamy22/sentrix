import React, { useEffect, useState } from 'react';
import { Wrench, ShieldCheck, ShieldOff } from 'lucide-react';
import { api } from '../services/api';
import { RegisteredTool } from '../types';

export const ConnectedToolsView: React.FC = () => {
  const [tools, setTools] = useState<RegisteredTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadTools();
  }, []);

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

  const toggleQuarantine = async (tool: RegisteredTool) => {
    try {
      if (tool.quarantined) {
        await api.releaseTool(tool.tool_id);
      } else {
        await api.quarantineTool(tool.tool_id, 'Operator quarantined tool via Connected Tools view');
      }
      await loadTools();
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#E6F1FF] flex items-center space-x-2">
            <Wrench className="w-4 h-4 text-[#00D4A6]" />
            <span>Registered Protected Tools</span>
          </h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Only registered, non-quarantined tools with verified manifest hashes can receive gateway execution tickets.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#FF3B55]/15 border border-[#FF3B55]/40 text-xs text-[#FF3B55]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="text-xs font-mono text-[#8496AA] py-8 text-center">Loading tool catalog...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tools.map((t) => (
            <div
              key={t.tool_id}
              className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-semibold text-[#E6F1FF]">{t.name}</div>
                    <div className="text-[11px] font-mono text-[#8496AA]">
                      {t.tool_id} • v{t.version} • Auth: {t.required_auth_level}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                      t.quarantined
                        ? 'bg-[#FF3B55]/15 text-[#FF3B55] border-[#FF3B55]/35'
                        : 'bg-[#00D4A6]/15 text-[#00D4A6] border-[#00D4A6]/35'
                    }`}
                  >
                    {t.quarantined ? 'QUARANTINED' : 'CONNECTED'}
                  </span>
                </div>

                {t.manifest?.description && (
                  <p className="text-xs text-[#A7B8CC]">{t.manifest.description}</p>
                )}

                <div className="p-3 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.10)] space-y-1.5 text-[11px] font-mono">
                  <div>
                    <span className="text-[#8496AA]">Allowed Operations: </span>
                    <span className="text-[#E6F1FF]">{t.permitted_operations.join(', ')}</span>
                  </div>
                  <div className="truncate" title={t.manifest_hash}>
                    <span className="text-[#8496AA]">Manifest SHA-256: </span>
                    <span className="text-[#00E5FF]">{t.manifest_hash}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <button
                  onClick={() => toggleQuarantine(t)}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                    t.quarantined
                      ? 'bg-[#00D4A6]/15 text-[#00D4A6] border-[#00D4A6]/35'
                      : 'bg-[#FF3B55]/15 text-[#FF3B55] border-[#FF3B55]/35'
                  }`}
                >
                  {t.quarantined ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
                  <span>{t.quarantined ? 'Release Quarantine' : 'Quarantine Tool'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
