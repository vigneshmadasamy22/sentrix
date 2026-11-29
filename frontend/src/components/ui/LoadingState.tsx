import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Synchronizing with live gateway...' }) => {
  return (
    <div className="py-16 flex flex-col items-center justify-center space-y-3 text-[#A7B8CC] font-mono text-xs">
      <Loader2 className="w-6 h-6 text-[#00E5FF] animate-spin" />
      <span className="tracking-wide text-xs">{message}</span>
    </div>
  );
};
