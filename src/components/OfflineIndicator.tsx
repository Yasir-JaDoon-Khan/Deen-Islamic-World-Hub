import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const { isOnline, justReconnected } = useOnlineStatus();

  if (isOnline && !justReconnected) {
    return null;
  }

  return (
    <div
      className="fixed bottom-20 md:bottom-5 left-4 z-40 animate-fade-in pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium shadow-md border backdrop-blur-md ${
          isOnline
            ? 'bg-[#E7F0EE]/95 dark:bg-[#142622]/95 text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149]/20 dark:border-[#74B8AB]/30'
            : 'bg-[#17211E]/92 dark:bg-[#ECF0EE]/95 text-[#F6F7F5] dark:text-[#17211E] border-black/15 dark:border-white/20'
        }`}
      >
        {isOnline ? (
          <>
            <Wifi className="w-3.5 h-3.5 shrink-0" />
            <span>Back online</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#E2C27E] dark:text-[#967232]" />
            <span>Offline mode · Saved content ready</span>
          </>
        )}
      </div>
    </div>
  );
};
