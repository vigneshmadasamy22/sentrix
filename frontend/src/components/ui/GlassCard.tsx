import React from 'react';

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
