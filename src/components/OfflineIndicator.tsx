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
            ? 'bg-[#E6EFE9]/95 dark:bg-[#142622]/95 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/20 dark:border-[#F6DC84]/30'
            : 'bg-[#0F2B21]/92 dark:bg-[#F7F1E2]/95 text-[#F8F2E4] dark:text-[#0F2B21] border-[#C9962F]/35 dark:border-[#E6BD58]/32'
        }`}
      >
        {isOnline ? (
          <>
            <Wifi className="w-3.5 h-3.5 shrink-0" />
            <span>Back online</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#E2C27E] dark:text-[#8E6312]" />
            <span>Offline mode · Saved content ready</span>
          </>
        )}
      </div>
    </div>
  );
};
