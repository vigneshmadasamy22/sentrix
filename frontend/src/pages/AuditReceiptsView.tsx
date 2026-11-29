import React, { useState, useEffect } from 'react';
import { FileText, ShieldCheck, ShieldAlert, CheckCircle2, XCircle, Search, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { AuditEvent } from '../types';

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
      setEvents(data);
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
      alert(`Verification error: ${e.message}`);
    } finally {
      setVerifying(false);
    }
  };

  const filtered = events.filter(e =>
    e.event_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.action_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.reason_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" />
            L. Tamper-Evident Audit Log & Cryptographic Receipts
          </h2>
          <p className="text-slate-400 text-xs mt-0.5">
            Cryptographically linked SHA-256 hash chain. Every tool action is sealed with previous hash and signed HMAC-SHA256 receipt.
          </p>
        </div>

        <button
          onClick={handleVerifyChain}
          disabled={verifying}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-black font-semibold text-xs transition disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4" />
          {verifying ? 'Recomputing SHA-256 Hashes...' : 'Cryptographically Verify Hash Chain'}
        </button>
      </div>

      {/* Verification Results Panel */}
      {verificationResult && (
        <div
          className={`p-4 rounded-xl border space-y-2 transition ${
            verificationResult.is_valid
              ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/20 border-red-500/40 text-red-200'
          }`}
        >
          <div className="flex items-center justify-between font-bold">
            <div className="flex items-center gap-2">
              {verificationResult.is_valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" />
              )}
              <span>
                {verificationResult.is_valid
                  ? `HASH CHAIN INTEGRITY INTACT — ${verificationResult.verified_records_count} RECORDS VERIFIED`
                  : 'TAMPER DETECTED IN AUDIT LOG'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              Genesis: 0000000000000000...
            </span>
          </div>
          {verificationResult.error_detail && (
            <div className="text-red-300 text-[11px] bg-black/50 p-2 rounded">
              {verificationResult.error_detail}
            </div>
          )}
        </div>
      )}

      {/* Search and Table */}
      <div className="bg-[#0b1713] border border-[#183228] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="relative w-80">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search event ID, action ID, or policy code..."
              className="w-full bg-black/60 border border-[#183228] rounded-lg pl-8 pr-3 py-1.5 text-slate-200 placeholder:text-slate-600 text-xs"
            />
          </div>
          <span className="text-slate-500 text-xs">{filtered.length} entries</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#183228] text-slate-400 bg-black/40">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Event ID</th>
                <th className="py-2.5 px-3">Action ID</th>
                <th className="py-2.5 px-3">Decision</th>
                <th className="py-2.5 px-3">Policy Reason</th>
                <th className="py-2.5 px-3">Previous Hash</th>
                <th className="py-2.5 px-3">Current Hash</th>
                <th className="py-2.5 px-3">HMAC Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#183228]/50">
              {filtered.map((e) => (
                <tr key={e.event_id} className="hover:bg-[#10221a]/50 transition">
                  <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                    {new Date(e.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2 px-3 text-slate-300 font-bold">{e.event_id}</td>
                  <td className="py-2 px-3 text-slate-400">{e.action_id}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        e.decision === 'BLOCK'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : e.decision === 'REQUIRE_APPROVAL'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {e.decision}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-300 font-mono text-[11px] truncate max-w-xs">{e.reason_code}</td>
                  <td className="py-2 px-3 text-slate-500 font-mono text-[10px]">{e.prev_hash.slice(0, 12)}...</td>
                  <td className="py-2 px-3 text-emerald-400 font-mono text-[10px]">{e.current_hash.slice(0, 12)}...</td>
                  <td className="py-2 px-3 text-amber-300 font-mono text-[10px]">
                    {e.receipt_signature ? e.receipt_signature.slice(0, 14) + '...' : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
