import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-14 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-[#1C140A]/95 border border-amber-400/50 text-amber-200 text-xs font-medium flex items-center gap-2 shadow-lg backdrop-blur-sm max-w-[92vw]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-300" />
      <span className="truncate">Offline mode — saved local records stay available</span>
    </div>
  );
}
