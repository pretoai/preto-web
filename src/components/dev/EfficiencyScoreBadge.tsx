import { Badge } from '@/components/ui/badge';

interface EfficiencyScoreBadgeProps {
  score: number | null | undefined;
}

export default function EfficiencyScoreBadge({ score }: EfficiencyScoreBadgeProps) {
  if (score === null || score === undefined) {
    return (
      <Badge variant="outline" className="text-xs font-mono tabular-nums text-muted-foreground">
        —
      </Badge>
    );
  }

  const className =
    score >= 80
      ? 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900 dark:text-green-300 dark:border-green-800'
      : score >= 60
      ? 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900 dark:text-yellow-300 dark:border-yellow-800'
      : 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-800';

  return (
    <Badge className={`text-xs font-mono tabular-nums ${className}`}>
      {score}
    </Badge>
  );
}
