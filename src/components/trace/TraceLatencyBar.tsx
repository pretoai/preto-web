import { useState } from 'react';
import type { TraceLatencyBreakdown } from '@/types/trace';

interface Props {
  latency: TraceLatencyBreakdown;
}

const STAGE_COLORS = [
  { key: 'auth_ms', label: 'Auth', color: 'bg-blue-400' },
  { key: 'pii_masking_ms', label: 'PII Masking', color: 'bg-purple-400' },
  { key: 'provider_ms', label: 'Provider', color: 'bg-emerald-400' },
  { key: 'response_forwarding_ms', label: 'Response', color: 'bg-orange-400' },
] as const;

export default function TraceLatencyBar({ latency }: Props) {
  const [tooltip, setTooltip] = useState<{ label: string; ms: number; pct: number } | null>(null);
  const total = latency.total_ms || 1;

  return (
    <div className="space-y-1">
      <div className="flex h-8 rounded-lg overflow-hidden gap-px relative" style={{ minWidth: 0 }}>
        {STAGE_COLORS.map(({ key, label, color }) => {
          const ms = latency[key];
          if (ms <= 0) return null;
          const pct = Math.max((ms / total) * 100, 0.5); // min 0.5% for visibility
          return (
            <div
              key={key}
              className={`${color} cursor-pointer transition-opacity hover:opacity-80 flex items-center justify-center`}
              style={{ width: `${pct}%` }}
              onMouseEnter={() => setTooltip({ label, ms, pct: Math.round((ms / total) * 100) })}
              onMouseLeave={() => setTooltip(null)}
            />
          );
        })}
      </div>

      {tooltip && (
        <div className="text-xs text-muted-foreground bg-popover border rounded px-2 py-1 inline-block">
          {tooltip.label}: {tooltip.ms.toFixed(1)}ms ({tooltip.pct}%)
        </div>
      )}

      <div className="flex gap-4 flex-wrap">
        {STAGE_COLORS.map(({ key, label, color }) => {
          const ms = latency[key];
          if (ms <= 0) return null;
          return (
            <div key={key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className={`w-2.5 h-2.5 rounded-sm ${color}`} />
              {label}: {ms.toFixed(0)}ms
            </div>
          );
        })}
      </div>
    </div>
  );
}
