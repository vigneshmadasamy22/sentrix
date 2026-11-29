import React from 'react';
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
