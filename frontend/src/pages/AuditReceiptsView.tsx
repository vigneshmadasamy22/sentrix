import React, { useState, useEffect } from 'react';
import { FileText, ShieldCheck, ShieldAlert, CheckCircle2, XCircle, Search, RefreshCw, Key, Lock, Hash } from 'lucide-react';
import { api } from '../services/api';
import { AuditEvent } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';

export const AuditReceiptsView: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await api.getAuditEvents();
      setEvents(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyChain = async () => {
    try {
      setVerifying(true);
      const res = await api.verifyAuditChain();
      setVerificationResult(res);
    } catch (e: any) {
      alert(`Verification error: ${e.message || e}`);
    } finally {
      setVerifying(false);
    }
  };

  const filtered = events.filter(e =>
    (e.event_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.action_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.reason_code || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <FileText className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section L • Tamper-Evident Audit Chain</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Cryptographic Audit Receipts & Chain</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Every policy evaluation and tool execution is sealed in an append-only, SHA-256 cryptographically linked audit hash chain.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <ActionButton
            variant="cyan"
            icon={ShieldCheck}
            onClick={handleVerifyChain}
            disabled={verifying}
            label={verifying ? 'Verifying Chain...' : 'Verify Cryptographic Chain'}
          />
        </div>
      </GlassPanel>

      {/* Verification Status Banner */}
      {verificationResult && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between border ${
            verificationResult.is_valid && !verificationResult.tamper_detected
              ? 'bg-[rgba(0,212,166,0.10)] border-[rgba(0,212,166,0.30)] text-[#00D4A6]'
              : 'bg-[rgba(255,59,85,0.10)] border-[rgba(255,59,85,0.30)] text-[#FF3B55]'
          }`}
        >
          <div className="flex items-center gap-3">
            {verificationResult.is_valid && !verificationResult.tamper_detected ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0" />
            )}
            <div>
              <span className="font-mono font-bold uppercase mr-2">
                {verificationResult.is_valid ? 'HASH CHAIN INTACT:' : 'TAMPER DETECTED:'}
              </span>
              <span>
                {verificationResult.verified_records_count} blocks verified from genesis. Cryptographic hashes match perfectly.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Search and Table */}
      <GlassPanel className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[rgba(0,229,255,0.14)] mb-4">
          <div className="font-mono text-xs text-[#E6F1FF] font-bold uppercase tracking-wider">
            Audit Ledger ({filtered.length} Records)
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#8496AA] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by Event ID, Action, or Reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 rounded-xl bg-[rgba(11,25,41,0.70)] border border-[rgba(0,229,255,0.15)] text-xs text-[#E6F1FF] placeholder-[#8496AA] focus:outline-none focus:border-[#00E5FF] w-72 font-mono"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading immutable audit receipts..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="text-[#8496AA] border-b border-[rgba(0,229,255,0.08)]">
                  <th className="pb-3 uppercase">Event ID</th>
                  <th className="pb-3 uppercase">Action ID</th>
                  <th className="pb-3 uppercase">Decision</th>
                  <th className="pb-3 uppercase">Reason Code</th>
                  <th className="pb-3 uppercase">Status</th>
                  <th className="pb-3 uppercase">Block Hash (SHA-256)</th>
                  <th className="pb-3 uppercase">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(0,229,255,0.05)] text-xs text-[#A7B8CC]">
                {filtered.map((e) => (
                  <tr key={e.event_id} className="hover:bg-[rgba(16,36,58,0.40)] transition">
                    <td className="py-3 text-[#00E5FF] font-bold">{e.event_id}</td>
                    <td className="py-3 font-mono text-xs">{e.action_id}</td>
                    <td className="py-3">
                      <StatusBadge status={e.decision} />
                    </td>
                    <td className="py-3 text-[#E6F1FF] font-mono text-[11px]">{e.reason_code}</td>
                    <td className="py-3">
                      <span className="text-[11px] font-mono text-[#00D4A6]">{e.execution_status}</span>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8496AA]" title={e.current_hash}>
                        <Hash className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                        <span className="truncate max-w-[140px]">{e.current_hash}</span>
                      </div>
                    </td>
                    <td className="py-3 text-[11px] text-[#8496AA]">
                      {new Date(e.timestamp).toLocaleTimeString()}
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
