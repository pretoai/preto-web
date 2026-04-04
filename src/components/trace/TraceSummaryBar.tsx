import { Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { TraceSummary, TraceLatencyBreakdown } from '@/types/trace';

interface Props {
  summary: TraceSummary;
  latency: TraceLatencyBreakdown;
}

export default function TraceSummaryBar({ summary, latency }: Props) {
  const costDisplay = summary.cost_usd < 0.01
    ? `$${(summary.cost_usd * 1000).toFixed(3)}m`
    : `$${summary.cost_usd.toFixed(4)}`;

  return (
    <div className="flex flex-wrap gap-4 items-center text-sm">
      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">Model</span>
        <Badge variant="secondary" className="font-mono text-xs">
          {summary.model ?? '—'}
        </Badge>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">Status</span>
        <Badge
          variant={summary.status === 'success' ? 'default' : 'destructive'}
          className={summary.status === 'success' ? 'bg-success text-white' : ''}
        >
          {summary.status === 'success' ? '✓ 200' : '✗ Error'}
        </Badge>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">Cost</span>
        <span className="font-medium">{costDisplay}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">Tokens</span>
        <span className="font-medium font-mono">
          {summary.input_tokens.toLocaleString()} → {summary.output_tokens.toLocaleString()}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">Total</span>
        <span className="font-medium">{latency.total_ms.toFixed(0)}ms</span>
      </div>

      {summary.pii_detected && (
        <div className="flex items-center gap-1.5">
          <Shield size={14} className="text-amber-500" />
          <span className="font-medium text-amber-600 dark:text-amber-400">
            {summary.pii_entities_masked} masked
          </span>
        </div>
      )}

      <div className="flex items-center gap-1.5 text-muted-foreground">
        <span>Preto overhead:</span>
        <span>{latency.preto_overhead_ms.toFixed(0)}ms ({latency.preto_overhead_pct}%)</span>
      </div>
    </div>
  );
}
