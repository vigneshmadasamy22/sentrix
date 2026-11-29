import React from 'react';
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
