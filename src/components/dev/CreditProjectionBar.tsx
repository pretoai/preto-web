import { AlertTriangle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import type { CreditProjection } from '@/types/developer';

interface CreditProjectionBarProps {
  quotaUsedPct: number | null;
  projection: CreditProjection | null;
}

export default function CreditProjectionBar({
  quotaUsedPct,
  projection,
}: CreditProjectionBarProps) {
  const pct = quotaUsedPct ?? projection?.quota_pct_used ?? null;

  if (pct === null) return null;

  const progressColor =
    pct >= 85
      ? '[&>div]:bg-red-500'
      : pct >= 60
      ? '[&>div]:bg-yellow-500'
      : '[&>div]:bg-green-500';

  const days = projection?.days_until_exhaustion ?? null;
  const exhaustDate = projection?.projected_exhaustion_date ?? null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Quota usage</span>
        <span className="tabular-nums font-medium">{pct.toFixed(1)}% used</span>
      </div>
      <Progress value={pct} className={`h-2 ${progressColor}`} />
      {days !== null && days < 30 && (
        <div className="flex items-center gap-1.5 text-xs text-orange-600 dark:text-orange-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          Quota exhausts in{' '}
          <span className="tabular-nums font-medium">{days}</span> day
          {days !== 1 ? 's' : ''}
          {exhaustDate && (
            <span className="text-muted-foreground">
              {' '}(est. {new Date(exhaustDate).toLocaleDateString()})
            </span>
          )}
        </div>
      )}
    </div>
  );
}
