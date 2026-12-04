import React, { useState, useEffect } from 'react';
import { UserCheck, Check, X, Lock } from 'lucide-react';
import { api } from '../services/api';
import { HumanApproval } from '../types';
import { GlassPanel } from '../components/ui/GlassPanel';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ActionButton } from '../components/ui/ActionButton';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export const HumanApprovalCenter: React.FC<{ onResolved?: () => void }> = ({ onResolved }) => {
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
      if (onResolved) onResolved();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <GlassPanel className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#FFB020] text-xs font-mono mb-1">
            <UserCheck className="w-4 h-4 text-[#FFB020]" />
            <span className="tracking-wider uppercase">Section F • Action-Bound Supervisor Approval</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Human Approval Center</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Cryptographic parameter-bound supervisor authorization. Approvals are signed via HMAC-SHA256, single-use, and cannot override absolute prohibitions.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-xl text-xs font-mono bg-[rgba(255,176,32,0.12)] text-[#FFB020] border border-[#FFB020]/30 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Single-Use Execution Binding
          </span>
        </div>
      </GlassPanel>

      <div className="space-y-4">
        {loading ? (
          <LoadingState message="Loading approval tickets from gateway..." />
        ) : approvals.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="No Pending Approval Tickets"
            description="All high-consequence operations have been resolved or none have been submitted yet. Trigger an external email dispatch to generate a ticket."
          />
        ) : (
          approvals.map((appr) => {
            const isPending = appr.status === 'PENDING';
            const isApproved = appr.status === 'APPROVED';
            return (
              <GlassPanel
                key={appr.approval_id}
                className={`p-6 space-y-4 transition ${
                  isPending
                    ? 'border-[#FFB020]/50 shadow-[0_0_20px_rgba(255,176,32,0.15)]'
                    : isApproved
                    ? 'border-[#00D4A6]/40'
                    : 'border-[rgba(0,229,255,0.15)]'
                }`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-[rgba(0,229,255,0.12)]">
                  <div className="flex items-center gap-3">
                    <StatusBadge status={appr.status} pulse={isPending} />
                    <span className="font-mono text-xs font-bold text-[#00E5FF]">{appr.approval_id}</span>
                    <span className="text-xs text-[#8496AA] font-mono">({appr.action_id})</span>
                  </div>
                  <div className="flex items-center space-x-3 text-[11px] font-mono text-[#8496AA]">
                    <span>Created: {new Date(appr.created_at).toLocaleTimeString()}</span>
                    <span>Expires: {new Date(appr.expires_at).toLocaleTimeString()}</span>
                  </div>
                </div>

                <div className="text-xs text-[#E6F1FF] font-sans font-medium bg-[rgba(7,17,31,0.50)] p-3.5 rounded-xl border border-[rgba(0,229,255,0.10)]">
                  <span className="text-[#FFB020] font-mono font-bold mr-2">[SUPERVISOR CHECK REQUIRED]:</span>
                  {appr.risk_summary || 'Sensitive outbound operation requires explicit compliance approval.'}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3 bg-[rgba(13,29,47,0.70)] rounded-xl border border-[rgba(0,229,255,0.10)] space-y-1">
                    <span className="text-[10px] text-[#8496AA] uppercase block">TARGET RESOURCE & DESTINATION</span>
                    <div className="text-[#E6F1FF] truncate">Resource: {appr.target_resource || 'N/A'}</div>
                    <div className="text-[#38BDF8] truncate">Destination: {appr.destination || 'N/A'}</div>
                  </div>

                  <div className="p-3 bg-[rgba(13,29,47,0.70)] rounded-xl border border-[rgba(0,229,255,0.10)] space-y-1">
                    <span className="text-[10px] text-[#8496AA] uppercase block">CRYPTOGRAPHIC ACTION BINDING</span>
                    <div className="text-[#A7B8CC] text-[10px] truncate">
                      Fingerprint: {appr.action_fingerprint ? `${appr.action_fingerprint.slice(0, 30)}...` : 'N/A'}
                    </div>
                    <div className="text-[#00D4A6] text-[10px] truncate">
                      HMAC Signature: {appr.signature ? `${appr.signature.slice(0, 30)}...` : 'PENDING APPROVAL SIGNATURE'}
                    </div>
                  </div>
                </div>

                {isPending && (
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[rgba(0,229,255,0.10)]">
                    <input
                      type="text"
                      value={justification}
                      onChange={(e) => setJustification(e.target.value)}
                      placeholder="Enter supervisor justification..."
                      className="w-full sm:flex-1 bg-[rgba(13,29,47,0.80)] border border-[rgba(0,229,255,0.18)] rounded-xl px-3 py-2 text-xs font-mono text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
                    />
                    <div className="flex items-center space-x-2 shrink-0">
                      <ActionButton
                        variant="teal"
                        icon={Check}
                        onClick={() => handleDecision(appr.approval_id, true)}
                      >
                        Authorize Action
                      </ActionButton>
                      <ActionButton
                        variant="danger"
                        icon={X}
                        onClick={() => handleDecision(appr.approval_id, false)}
                      >
                        Reject
                      </ActionButton>
                    </div>
                  </div>
                )}
              </GlassPanel>
            );
          })
        )}
      </div>
    </div>
  );
};
