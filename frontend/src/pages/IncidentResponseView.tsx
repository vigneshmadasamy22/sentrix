import React, { useState, useEffect } from 'react';
import { AlertTriangle, Power, ShieldAlert, CheckCircle, Shield } from 'lucide-react';
import { api } from '../services/api';
import { Incident } from '../types';

export const IncidentResponseView: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isFrozen, setIsFrozen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadIncidents();
  }, []);

  const loadIncidents = async () => {
    try {
      setLoading(true);
      const data = await api.getIncidents();
      setIncidents(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFreeze = async () => {
    try {
      if (!isFrozen) {
        await api.freezeSession('sess-default');
        setIsFrozen(true);
      } else {
        await api.unfreezeSession('sess-default');
        setIsFrozen(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div>
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          K. Incident Response & Containment Console
        </h2>
        <p className="text-slate-400 text-xs mt-0.5">
          Real-time incident tracking, adaptive capability reductions, and session-level kill-switch execution.
        </p>
      </div>

      {/* Session Containment Status */}
      <div className="bg-[#0b1713] border border-[#183228] p-5 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Session Kill-Switch & Adaptive Containment
            </h3>
            <p className="text-slate-400 text-[11px] mt-0.5 font-sans">
              Engaging the kill-switch halts all tool requests for the active session across all tools immediately.
            </p>
          </div>
          <button
            onClick={handleToggleFreeze}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition text-xs ${
              isFrozen
                ? 'bg-red-600 text-white animate-pulse'
                : 'bg-red-950/40 text-red-300 border border-red-500/40 hover:bg-red-900/50'
            }`}
          >
            <Power className="w-4 h-4" />
            {isFrozen ? 'SESSION FROZEN (Click to Restore)' : 'ENGAGE SESSION KILL-SWITCH'}
          </button>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="bg-[#0b1713] border border-[#183228] rounded-xl overflow-hidden space-y-2">
        <div className="p-3.5 bg-black/40 border-b border-[#183228] flex items-center justify-between text-xs font-bold text-slate-300 uppercase">
          <span>Security Incident Records ({incidents.length})</span>
        </div>

        {incidents.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No active incidents. Canary honeytokens and DLP monitors have not triggered.
          </div>
        ) : (
          <div className="divide-y divide-[#183228]/50">
            {incidents.map((inc) => (
              <div key={inc.incident_id} className="p-4 space-y-1.5 hover:bg-[#10221a]/50 transition">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-200">
                    <span className="text-amber-400">{inc.incident_id}</span>
                    <span>•</span>
                    <span className="text-red-300">{inc.title}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                    {inc.severity}
                  </span>
                </div>
                <div className="text-slate-300 text-[11px] font-sans leading-relaxed">
                  {inc.description}
                </div>
                <div className="text-[10px] text-slate-500 flex items-center gap-3 pt-1">
                  <span>Task: {inc.task_id || 'N/A'}</span>
                  <span>Action: {inc.action_id || 'N/A'}</span>
                  <span>Status: <span className="text-amber-400 font-bold">{inc.status}</span></span>
                  <span>Logged: {new Date(inc.created_at).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
