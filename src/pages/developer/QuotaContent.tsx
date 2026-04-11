import { useDevQuota } from '@/hooks/useDeveloper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { DevQuotaToolStatus } from '@/types/developer';

export default function QuotaContent() {
  const { data, loading, error } = useDevQuota();

  if (loading) return <Skeleton className="h-60 w-full" />;
  if (error) return <p className="text-sm text-red-500">Failed to load quota: {error.message}</p>;
  if (!data || data.tools.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        No quota data yet. Set a plan type on your tools to track budget utilisation.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <Card>
        <CardContent className="pt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">Billing period</p>
            <p className="font-medium">
              {data.billing_period_start} → {data.billing_period_end}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Total spent</p>
            <p className="font-medium">${data.total_spent_usd.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>

      {data.tools.map((tool) => (
        <ToolQuotaCard key={tool.tool_name} tool={tool} />
      ))}
    </div>
  );
}

function ToolQuotaCard({ tool }: { tool: DevQuotaToolStatus }) {
  const pct = tool.utilization_pct ?? 0;
  const barColor = pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-amber-500' : 'bg-green-500';

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            {tool.on_track ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            )}
            <span className="capitalize">{tool.tool_name.replace('_', ' ')}</span>
            {tool.plan_type && <Badge variant="secondary" className="text-xs">{tool.plan_type}</Badge>}
          </div>
          <span className="text-xs font-normal text-muted-foreground">
            {tool.days_until_reset !== null ? `${tool.days_until_reset}d until reset` : ''}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {tool.estimated_monthly_budget_usd !== null && (
          <>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>${tool.spent_this_month_usd.toFixed(2)} spent</span>
              <span>${tool.estimated_monthly_budget_usd.toFixed(2)} budget</span>
            </div>
            <Progress value={Math.min(pct, 100)} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {pct.toFixed(1)}% used
              {tool.remaining_usd !== null && ` · $${tool.remaining_usd.toFixed(2)} remaining`}
              {tool.projected_overage_usd && tool.projected_overage_usd > 0 && (
                <span className="text-red-500 ml-1">· ${tool.projected_overage_usd.toFixed(2)} projected overage</span>
              )}
            </p>
          </>
        )}
        {tool.estimated_monthly_budget_usd === null && (
          <p className="text-xs text-muted-foreground">
            ${tool.spent_this_month_usd.toFixed(2)} spent this month · no budget set
          </p>
        )}
      </CardContent>
    </Card>
  );
}
