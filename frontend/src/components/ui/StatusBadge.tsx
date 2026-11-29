import React from 'react';

export type StatusType =
  | 'ALLOW'
  | 'BLOCK'
  | 'REQUIRE_APPROVAL'
  | 'RESTRICT'
  | 'QUARANTINE'
  | 'FAIL_SAFE'
  | 'HEALTHY'
  | 'ACTIVE'
  | 'RUNNING'
  | 'RESOLVED'
  | 'INVESTIGATING'
  | 'PENDING'
  | 'PASSED'
  | 'FAILED'
  | 'BLOCKED'
  | string;

export interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | string;
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  className = '',
  size = 'md',
  pulse = true
}) => {
  const norm = (status || '').toUpperCase();

  let colors = 'bg-[rgba(167,184,204,0.12)] text-[#A7B8CC] border-[rgba(167,184,204,0.25)]';

  if (['ALLOW', 'HEALTHY', 'ACTIVE', 'PASSED', 'RESOLVED', 'SUCCESS', 'AUTHORIZED'].includes(norm)) {
    colors = 'bg-[rgba(0,212,166,0.12)] text-[#00D4A6] border-[rgba(0,212,166,0.30)] shadow-[0_0_10px_rgba(0,212,166,0.12)]';
  } else if (['BLOCK', 'CRITICAL', 'FAILED', 'HIGH', 'ATTACK', 'PREVENTED', 'CORRUPTED'].includes(norm)) {
    colors = 'bg-[rgba(255,59,85,0.12)] text-[#FF3B55] border-[rgba(255,59,85,0.30)] shadow-[0_0_10px_rgba(255,59,85,0.12)]';
  } else if (['REQUIRE_APPROVAL', 'PENDING', 'WARNING', 'MEDIUM', 'INVESTIGATING', 'REVIEW'].includes(norm)) {
    colors = 'bg-[rgba(255,176,32,0.12)] text-[#FFB020] border-[rgba(255,176,32,0.30)] shadow-[0_0_10px_rgba(255,176,32,0.12)]';
  } else if (['RESTRICT', 'QUARANTINE', 'FAIL_SAFE', 'LOCKED', 'CONTAINED'].includes(norm)) {
    colors = 'bg-[rgba(0,229,255,0.12)] text-[#00E5FF] border-[rgba(0,229,255,0.30)] shadow-[0_0_10px_rgba(0,229,255,0.12)]';
  } else if (['RUNNING', 'ACTIVE_SESSION', 'BENIGN'].includes(norm)) {
    colors = 'bg-[rgba(56,189,248,0.12)] text-[#38BDF8] border-[rgba(56,189,248,0.30)] shadow-[0_0_10px_rgba(56,189,248,0.12)]';
  }

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center rounded-full font-mono font-semibold tracking-wider uppercase border ${sizeClass} ${colors} ${className}`}
    >
      {pulse && <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 animate-pulse opacity-80" />}
      {label || status}
    </span>
  );
};
