import { useState } from 'react';
import { Info, AlertCircle, Clock, Copy, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import type { DeveloperProfileResponse } from '@/types/developer';

interface DaemonStatusBannerProps {
  profile: DeveloperProfileResponse | null;
}

function CopyBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy. Please try again.');
    }
  }

  return (
    <pre
      className="mt-2 flex items-center justify-between rounded bg-black/10 px-3 py-2 text-xs font-mono cursor-pointer hover:bg-black/20 transition-colors duration-150"
      onClick={handleCopy}
    >
      <span>{code}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 ml-2" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 ml-2 opacity-60" />
      )}
    </pre>
  );
}

export default function DaemonStatusBanner({ profile }: DaemonStatusBannerProps) {
  if (!profile || !profile.last_daemon_heartbeat_at) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Info className="h-4 w-4 shrink-0" />
          Install the daemon to start tracking your AI coding sessions
        </div>
        <CopyBlock code="pip install preto && preto init" />
      </div>
    );
  }

  const heartbeat = new Date(profile.last_daemon_heartbeat_at);
  const now = new Date();
  const diffMs = now.getTime() - heartbeat.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffMins = diffMs / (1000 * 60);

  if (diffMins < 30) {
    return null;
  }

  if (diffHours > 24) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
        <div className="flex items-center gap-2 text-sm font-medium">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Daemon disconnected — last seen {formatDistanceToNow(heartbeat)} ago
        </div>
        <CopyBlock code="preto status" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-200">
      <Clock className="h-4 w-4 shrink-0" />
      Last data received {formatDistanceToNow(heartbeat)} ago
    </div>
  );
}
