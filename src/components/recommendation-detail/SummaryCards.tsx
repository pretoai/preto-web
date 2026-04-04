import { TrendingDown, Activity, AlertTriangle, Wrench } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { RecommendationType } from '@/types/types';

interface SummaryCardsProps {
  monthly_savings: number;
  affected_requests: number;
  savings_percentage: number;
  effort: string;
  rec_type: RecommendationType;
}

const EFFORT_LABELS: Record<string, string> = {
  easy: 'Easy · ~5 min',
  medium: 'Medium · ~1 hr',
  hard: 'Hard · ~1 day',
};

const EFFORT_COLORS: Record<string, string> = {
  easy: 'text-green-600 dark:text-green-400',
  medium: 'text-yellow-600 dark:text-yellow-400',
  hard: 'text-red-600 dark:text-red-400',
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function SummaryCards({ monthly_savings, affected_requests, savings_percentage, effort }: SummaryCardsProps) {
  const hasSavings = monthly_savings > 0;
  const effortLabel = EFFORT_LABELS[effort] || (effort ? effort.charAt(0).toUpperCase() + effort.slice(1) : 'Medium');
  const effortColor = EFFORT_COLORS[effort] || 'text-foreground';

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Monthly Savings */}
      <Card className="border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50 dark:from-green-950/20 to-transparent">
        <CardContent className="pt-5 pb-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-green-600 dark:text-green-400" />
            <span className="text-xs font-medium text-muted-foreground">Monthly Savings</span>
          </div>
          {hasSavings ? (
            <>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400 tabular-nums">
                {formatCurrency(monthly_savings)}
              </p>
              {savings_percentage > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  {savings_percentage.toFixed(0)}% of affected spend
                </p>
              )}
            </>
          ) : (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <p className="text-2xl font-bold text-foreground tabular-nums">$0</p>
                    <p className="text-xs text-muted-foreground mt-1 underline decoration-dotted cursor-help">
                      Estimate pending
                    </p>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  Need 7+ days of traffic to calculate savings estimate.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </CardContent>
      </Card>

      {/* Affected Requests */}
      <Card className="border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 dark:from-blue-950/20 to-transparent">
        <CardContent className="pt-5 pb-5">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-xs font-medium text-muted-foreground">Affected Requests</span>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {affected_requests > 0 ? affected_requests.toLocaleString() : '—'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">requests per month</p>
        </CardContent>
      </Card>

      {/* Wasted Spend */}
      <Card className="border-red-200 dark:border-red-800 bg-gradient-to-br from-red-50 dark:from-red-950/20 to-transparent">
        <CardContent className="pt-5 pb-5">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span className="text-xs font-medium text-muted-foreground">Wasted Spend</span>
          </div>
          {hasSavings ? (
            <>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">
                {formatCurrency(monthly_savings)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">per month wasted</p>
            </>
          ) : (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <p className="text-2xl font-bold text-foreground tabular-nums">$0</p>
                    <p className="text-xs text-muted-foreground mt-1 underline decoration-dotted cursor-help">
                      Estimate pending
                    </p>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  Need 7+ days of traffic to calculate wasted spend estimate.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </CardContent>
      </Card>

      {/* Effort Level */}
      <Card className="border-border">
        <CardContent className="pt-5 pb-5">
          <div className="flex items-center gap-2 mb-2">
            <Wrench className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground">Implementation</span>
          </div>
          <p className={`text-2xl font-bold tabular-nums ${effortColor}`}>
            {effortLabel.split(' · ')[0]}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {effortLabel.split(' · ')[1] || 'effort required'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
