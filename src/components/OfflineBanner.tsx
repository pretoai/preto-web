import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { WifiOff } from 'lucide-react';

/**
 * Banner that appears at the top of the screen when offline
 * Auto-hides when network connection is restored
 */
export function OfflineBanner() {
  const isOnline = useNetworkStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-destructive text-destructive-foreground px-4 py-3 shadow-lg">
      <div className="flex items-center justify-center gap-2">
        <WifiOff className="h-4 w-4" />
        <p className="text-sm font-medium">
          You're offline. Some features may not work.
        </p>
      </div>
    </div>
  );
}
