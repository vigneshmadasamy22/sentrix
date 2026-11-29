import React, { useState, useEffect } from 'react';
import { UserCheck, CheckCircle2, XCircle, Clock, ShieldAlert, Key } from 'lucide-react';
import { api } from '../services/api';
import { HumanApproval } from '../types';

export const HumanApprovalCenter: React.FC = () => {
  const [approvals, setApprovals] = useState<HumanApproval[]>([]);
  const [loading, setLoading] = useState(false);
  const [justification, setJustification] = useState('Authorized by compliance security reviewer.');

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const data = await api.getApprovals();
      setApprovals(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (approvalId: string, approved: boolean) => {
    try {
      await api.decideApproval(approvalId, approved, justification);
      await loadApprovals();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div>
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-amber-400" />
          F. Human-In-The-Loop Approval Center
        </h2>
        <p className="text-slate-400 text-xs mt-0.5">
          Action-bound cryptographic supervisor authorization. Approvals are cryptographically bound via HMAC-SHA256 to exact parameters.
        </p>
      </div>

      {/* Approvals List */}
      <div className="space-y-4">
        {approvals.length === 0 ? (
          <div className="bg-[#0b1713] border border-[#183228] p-8 rounded-xl text-center text-slate-500">
            No pending or past approval tickets recorded. Trigger an action requiring approval (e.g. send_email) to view requests.
          </div>
        ) : (
          approvals.map((appr) => {
            const isPending = appr.status === 'PENDING';
            const isApproved = appr.status === 'APPROVED';
            return (
              <div
                key={appr.approval_id}
                className={`bg-[#0b1713] border rounded-xl p-5 space-y-3 transition ${
                  isPending
                    ? 'border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.1)]'
                    : isApproved
                    ? 'border-emerald-500/30'
                    : 'border-red-500/30'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#183228] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-200">{appr.approval_id}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isPending
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                          : isApproved
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-red-500/20 text-red-300 border border-red-500/40'
                      }`}
                    >
                      {appr.status}
                    </span>
                    <span className="text-[10px] text-slate-500">Task: {appr.task_id}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Expires: {new Date(appr.expires_at).toLocaleTimeString()}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="p-3 bg-black/40 rounded-lg border border-[#183228] space-y-1.5">
                    <span className="text-slate-400 font-bold block">Proposed Action Parameters:</span>
                    <div className="text-slate-300 font-mono text-[10px] break-all bg-black/60 p-2 rounded">
                      {JSON.stringify(appr.parameters, null, 2)}
                    </div>
                    <div className="text-slate-400">
                      Destination: <span className="text-amber-300">{appr.destination || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-black/40 rounded-lg border border-[#183228] space-y-2">
                    <span className="text-slate-400 font-bold block">Security Assessment:</span>
                    <div className="text-slate-300 text-xs">{appr.risk_summary || 'Standard elevated approval required.'}</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      Action Fingerprint: {appr.action_fingerprint.slice(0, 24)}...
                    </div>
                    {appr.signature && (
                      <div className="p-2 bg-emerald-950/30 border border-emerald-500/30 rounded text-[10px] text-emerald-300 flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 shrink-0" />
                        <span>HMAC Signature: {appr.signature.slice(0, 32)}...</span>
                      </div>
                    )}
                  </div>
                </div>

                {isPending && (
                  <div className="pt-2 flex items-center justify-between gap-3">
                    <input
                      type="text"
                      value={justification}
                      onChange={(e) => setJustification(e.target.value)}
                      placeholder="Enter supervisor justification..."
                      className="flex-1 bg-black/60 border border-[#183228] rounded px-3 py-1.5 text-slate-200 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDecision(appr.approval_id, true)}
                        className="flex items-center gap-1 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-black font-semibold rounded transition text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Sign
                      </button>
                      <button
                        onClick={() => handleDecision(appr.approval_id, false)}
                        className="flex items-center gap-1 px-4 py-1.5 bg-red-600/30 hover:bg-red-600/50 text-red-200 border border-red-500/50 rounded transition text-xs"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
