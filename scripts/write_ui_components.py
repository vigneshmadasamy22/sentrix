import os

BASE_DIR = r"C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\frontend\src\components\ui"
os.makedirs(BASE_DIR, exist_ok=True)

# 1. GlassPanel.tsx
glass_panel_code = '''import React from 'react';

export interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({ children, className = '', glow = false }) => {
  return (
    <div
      className={`rounded-2xl bg-[rgba(16,36,58,0.72)] backdrop-blur-md border border-[rgba(0,229,255,0.14)] ${
        glow ? 'shadow-[0_0_25px_rgba(0,229,255,0.15)] border-[rgba(0,229,255,0.35)]' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
'''

# 2. GlassCard.tsx
glass_card_code = '''import React from 'react';

export interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  hover = true,
  onClick
}) => {
  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-2xl bg-[rgba(16,36,58,0.55)] border border-[rgba(0,229,255,0.12)] transition duration-200 ${
        hover
          ? 'hover:border-[rgba(0,229,255,0.35)] hover:bg-[rgba(16,36,58,0.85)] hover:shadow-[0_0_20px_rgba(0,229,255,0.10)]'
          : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
'''

# 3. StatusBadge.tsx
status_badge_code = '''import React from 'react';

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
'''

# 4. MetricCard.tsx
metric_card_code = '''import React from 'react';
import { LucideIcon } from 'lucide-react';
import { GlassCard } from './GlassCard';

export interface MetricCardProps {
  title?: string;
  label?: string;
  value: string | number;
  subtitle?: string;
  subLabel?: string;
  subValue?: string;
  variant?: string;
  icon: LucideIcon;
  badge?: string;
  badgeColor?: 'cyan' | 'teal' | 'warning' | 'critical' | 'neutral' | string;
  color?: 'cyan' | 'teal' | 'warning' | 'critical' | 'neutral' | string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  label,
  value,
  subtitle,
  subLabel,
  subValue,
  variant,
  icon: Icon,
  badge,
  badgeColor = 'cyan',
  color
}) => {
  const chosenColor = color || (variant === 'danger' || variant === 'critical' ? 'critical' : variant === 'teal' || variant === 'success' ? 'teal' : variant === 'warning' ? 'warning' : 'cyan');

  const iconColorMap: Record<string, string> = {
    cyan: 'text-[#00E5FF] bg-[rgba(0,229,255,0.10)] border-[rgba(0,229,255,0.25)]',
    teal: 'text-[#00D4A6] bg-[rgba(0,212,166,0.10)] border-[rgba(0,212,166,0.25)]',
    warning: 'text-[#FFB020] bg-[rgba(255,176,32,0.10)] border-[rgba(255,176,32,0.25)]',
    critical: 'text-[#FF3B55] bg-[rgba(255,59,85,0.10)] border-[rgba(255,59,85,0.25)]',
    neutral: 'text-[#A7B8CC] bg-[rgba(167,184,204,0.10)] border-[rgba(167,184,204,0.25)]'
  };

  const badgeColorMap: Record<string, string> = {
    cyan: 'bg-[rgba(0,229,255,0.12)] text-[#00E5FF] border-[rgba(0,229,255,0.30)]',
    teal: 'bg-[rgba(0,212,166,0.12)] text-[#00D4A6] border-[rgba(0,212,166,0.30)]',
    warning: 'bg-[rgba(255,176,32,0.12)] text-[#FFB020] border-[rgba(255,176,32,0.30)]',
    critical: 'bg-[rgba(255,59,85,0.12)] text-[#FF3B55] border-[rgba(255,59,85,0.30)]',
    neutral: 'bg-[rgba(167,184,204,0.12)] text-[#A7B8CC] border-[rgba(167,184,204,0.30)]'
  };

  const displayTitle = title || label || 'Metric';
  const displaySubtitle = subtitle || (subLabel && subValue ? `${subLabel}: ${subValue}` : subLabel || subValue);

  return (
    <GlassCard className="flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <span className="text-xs font-mono font-medium text-[#8496AA] tracking-wider uppercase">
            {displayTitle}
          </span>
          <div className="text-2xl font-bold font-mono text-[#E6F1FF] tracking-tight">
            {value}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl border ${iconColorMap[chosenColor] || iconColorMap.cyan}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {(displaySubtitle || badge) && (
        <div className="mt-4 pt-3 border-t border-[rgba(0,229,255,0.08)] flex items-center justify-between text-xs">
          {displaySubtitle && <span className="text-[#A7B8CC] font-mono text-[11px]">{displaySubtitle}</span>}
          {badge && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${badgeColorMap[badgeColor] || badgeColorMap.cyan}`}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </GlassCard>
  );
};
'''

# 5. ActionButton.tsx
action_button_code = '''import React from 'react';
import { LucideIcon, Loader2 } from 'lucide-react';

export interface ActionButtonProps {
  label?: string;
  onClick?: () => void;
  icon?: LucideIcon;
  variant?: 'cyan' | 'teal' | 'critical' | 'ghost' | 'danger' | 'warning' | 'primary' | string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  children?: React.ReactNode;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  label,
  onClick,
  icon: Icon,
  variant = 'cyan',
  disabled = false,
  loading = false,
  className = '',
  size = 'md',
  type = 'button',
  children
}) => {
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-xs',
    lg: 'px-5 py-2.5 text-sm'
  };

  const normVariant = variant === 'danger' ? 'critical' : variant === 'primary' ? 'cyan' : variant;

  const variantStyles: Record<string, string> = {
    cyan: 'bg-[rgba(0,229,255,0.15)] text-[#00E5FF] border-[rgba(0,229,255,0.40)] hover:bg-[rgba(0,229,255,0.25)] hover:shadow-[0_0_15px_rgba(0,229,255,0.25)]',
    teal: 'bg-[rgba(0,212,166,0.15)] text-[#00D4A6] border-[rgba(0,212,166,0.40)] hover:bg-[rgba(0,212,166,0.25)] hover:shadow-[0_0_15px_rgba(0,212,166,0.25)]',
    critical: 'bg-[rgba(255,59,85,0.15)] text-[#FF3B55] border-[rgba(255,59,85,0.40)] hover:bg-[rgba(255,59,85,0.25)] hover:shadow-[0_0_15px_rgba(255,59,85,0.25)]',
    warning: 'bg-[rgba(255,176,32,0.15)] text-[#FFB020] border-[rgba(255,176,32,0.40)] hover:bg-[rgba(255,176,32,0.25)] hover:shadow-[0_0_15px_rgba(255,176,32,0.25)]',
    ghost: 'bg-[rgba(16,36,58,0.40)] text-[#A7B8CC] border-[rgba(0,229,255,0.12)] hover:text-[#E6F1FF] hover:border-[rgba(0,229,255,0.30)]'
  };

  const buttonText = children || label;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-mono font-semibold tracking-wide border transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${sizeStyles[size]} ${variantStyles[normVariant] || variantStyles.cyan} ${className}`}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : Icon ? (
        <Icon className="w-3.5 h-3.5" />
      ) : null}
      {buttonText && <span>{buttonText}</span>}
    </button>
  );
};
'''

files = {
    "GlassPanel.tsx": glass_panel_code,
    "GlassCard.tsx": glass_card_code,
    "StatusBadge.tsx": status_badge_code,
    "MetricCard.tsx": metric_card_code,
    "ActionButton.tsx": action_button_code,
}

for name, content in files.items():
    p = os.path.join(BASE_DIR, name)
    with open(p, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Wrote {name} ({len(content)} bytes)")
