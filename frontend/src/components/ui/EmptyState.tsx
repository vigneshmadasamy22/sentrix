import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon: Icon = Inbox,
  actionText,
  onAction
}) => {
  return (
    <div className="py-12 px-6 rounded-2xl bg-[rgba(16,36,58,0.35)] border border-[rgba(0,229,255,0.10)] flex flex-col items-center justify-center text-center space-y-3">
      <div className="p-3 rounded-2xl bg-[rgba(0,229,255,0.08)] border border-[rgba(0,229,255,0.20)] text-[#00E5FF]">
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <h4 className="text-sm font-bold text-[#E6F1FF] font-sans">{title}</h4>
        <p className="text-xs text-[#8496AA] mt-1 max-w-sm leading-relaxed">{description}</p>
      </div>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="mt-2 px-3.5 py-1.5 rounded-xl text-xs font-mono font-semibold bg-[rgba(0,229,255,0.15)] text-[#00E5FF] border border-[rgba(0,229,255,0.35)] hover:bg-[rgba(0,229,255,0.25)] transition"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};
