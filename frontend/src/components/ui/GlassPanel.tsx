import React from 'react';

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
