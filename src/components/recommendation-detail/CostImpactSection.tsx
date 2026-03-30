import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CostImpactSectionProps {
  monthly_savings: number;
  savings_percentage: number;
  total_potential_savings?: number;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function CostImpactSection({ monthly_savings, savings_percentage, total_potential_savings }: CostImpactSectionProps) {
  if (savings_percentage <= 0 || monthly_savings <= 0) return null;

  const currentCost = monthly_savings / (savings_percentage / 100);
  const afterCost = currentCost - monthly_savings;
  const contextPct = total_potential_savings && total_potential_savings > 0
    ? (monthly_savings / total_potential_savings) * 100
    : null;

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Cost Impact</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          {/* Current */}
          <div className="text-center sm:text-left">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Current Spend</p>
            <p className="text-2xl font-bold text-foreground tabular-nums">{formatCurrency(currentCost)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">per month on this category</p>
          </div>

          {/* Arrow */}
          <div className="flex items-center justify-center">
            <div className="flex flex-col items-center gap-1">
              <ArrowRight className="w-6 h-6 text-muted-foreground hidden sm:block" />
              <div className="sm:hidden flex items-center gap-2 text-muted-foreground">
                <div className="h-px w-8 bg-border" />
                <ArrowRight className="w-4 h-4" />
                <div className="h-px w-8 bg-border" />
              </div>
            </div>
          </div>

          {/* After */}
          <div className="text-center sm:text-right">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">After Implementation</p>
            <p className="text-2xl font-bold text-foreground tabular-nums">{formatCurrency(Math.max(afterCost, 0))}</p>
            <p className="text-xs text-muted-foreground mt-0.5">projected spend</p>
          </div>
        </div>

        {/* Savings highlight */}
        <div className="mt-4 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 flex items-center justify-between">
          <span className="text-sm font-medium text-green-800 dark:text-green-300">You Save</span>
          <span className="text-xl font-bold text-green-600 dark:text-green-400 tabular-nums">
            {formatCurrency(monthly_savings)}/mo
          </span>
        </div>

        {contextPct !== null && (
          <p className="text-xs text-muted-foreground mt-3 text-center">
            This recommendation accounts for <strong>{contextPct.toFixed(0)}%</strong> of your{' '}
            {formatCurrency(total_potential_savings!)} total potential savings.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
