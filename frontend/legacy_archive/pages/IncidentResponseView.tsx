import React, { useState, useEffect } from 'react';
import { AlertTriangle, Power, ShieldAlert, CheckCircle, Shield, AlertOctagon, Terminal } from 'lucide-react';
import { api } from '../services/api';
import { Incident } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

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
      setIncidents(data || []);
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
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#FF3B55] text-xs font-mono mb-1">
            <AlertTriangle className="w-4 h-4 text-[#FF3B55]" />
            <span className="tracking-wider uppercase">Section K • Incident Response & Containment</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Incident Response & Kill-Switch Console</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Real-time security incident tracking, automated quarantine triggers, and emergency session-level containment.
          </p>
        </div>

        {/* Emergency Kill Switch */}
        <div className="flex items-center gap-3">
          <ActionButton
            variant={isFrozen ? 'teal' : 'critical'}
            icon={Power}
            onClick={handleToggleFreeze}
            label={isFrozen ? 'Resume Session (Unfreeze)' : 'EMERGENCY KILL SWITCH (Freeze)'}
          />
        </div>
      </GlassPanel>

      {/* Freeze Status Alert Banner */}
      {isFrozen && (
        <div className="p-4 rounded-2xl bg-[rgba(255,59,85,0.15)] border border-[#FF3B55] text-xs text-[#E6F1FF] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertOctagon className="w-6 h-6 text-[#FF3B55] animate-pulse" />
            <div>
              <span className="text-[#FF3B55] font-mono font-bold uppercase mr-2">SESSION FROZEN:</span>
              All tool execution and assistant actions are currently halted. Security gateway is enforcing default-deny quarantine.
            </div>
          </div>
        </div>
      )}

      {/* Incident List */}
      <GlassPanel className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(0,229,255,0.14)] mb-4 font-mono text-xs">
          <span className="text-[#E6F1FF] font-bold uppercase tracking-wider">
            Detected Security Incidents ({incidents.length})
          </span>
          <span className="text-[#8496AA]">Live Threat Monitor</span>
        </div>

        {loading ? (
          <LoadingState message="Fetching live incidents from security gateway..." />
        ) : incidents.length === 0 ? (
          <EmptyState
            title="Zero Critical Incidents"
            description="The security gateway has contained all unauthorized tool requests. No unresolved incidents pending."
            icon={CheckCircle}
          />
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <GlassCard key={inc.incident_id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={inc.severity} />
                    <span className="text-xs font-mono font-bold text-[#E6F1FF]">{inc.title}</span>
                  </div>
                  <p className="text-xs text-[#A7B8CC] font-sans">{inc.description}</p>
                  <div className="text-[11px] font-mono text-[#8496AA] flex items-center gap-4 pt-1">
                    <span>Incident ID: {inc.incident_id}</span>
                    {inc.task_id && <span>Task: {inc.task_id}</span>}
                    <span>{new Date(inc.created_at).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={inc.status} />
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
};
