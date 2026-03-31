import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getRecommendationTracking } from '@/services/api';
import type { TrackingResponse } from '@/services/api';

interface PostImplementationChartProps {
  recommendationId: string | number;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatDelta(before: number, after: number) {
  if (before === 0) return null;
  const delta = ((after - before) / before) * 100;
  return delta;
}

export default function PostImplementationChart({ recommendationId }: PostImplementationChartProps) {
  const [data, setData] = useState<TrackingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    getRecommendationTracking(recommendationId)
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => { if (!cancelled) setError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [recommendationId]);

  if (loading) {
    return (
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Post-Implementation Impact</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[220px] w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) return null;

  const chartData = data.points.map((p) => ({
    date: formatDate(p.date),
    value: p.value,
    period: p.period,
  }));

  const implDate = new Date(data.implemented_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  const delta = formatDelta(data.avg_before, data.avg_after);
  const improved = delta !== null && delta < 0;

  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Post-Implementation Impact</CardTitle>
            <CardDescription>Daily cost before vs. after implementation on {implDate}</CardDescription>
          </div>
          {delta !== null && (
            <Badge
              className={
                improved
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400'
                  : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400'
              }
            >
              {improved ? '▼' : '▲'} {Math.abs(delta).toFixed(1)}% {improved ? 'savings' : 'increase'}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-6 mb-3 text-sm">
          <div>
            <span className="text-muted-foreground">Avg before: </span>
            <span className="font-medium">${data.avg_before.toFixed(2)}/day</span>
          </div>
          <div>
            <span className="text-muted-foreground">Avg after: </span>
            <span className={`font-medium ${improved ? 'text-green-600 dark:text-green-400' : ''}`}>
              ${data.avg_after.toFixed(2)}/day
            </span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip
              contentStyle={{
                background: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '6px',
                fontSize: 12,
              }}
              formatter={(val: number) => [`$${val.toFixed(4)}`, data.metric_label]}
            />
            <ReferenceLine
              x={implDate}
              stroke="hsl(var(--muted-foreground))"
              strokeDasharray="4 2"
              label={{ value: 'Implemented', position: 'top', fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
            />
            <Bar dataKey="value" radius={[2, 2, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={
                    entry.period === 'before'
                      ? 'hsl(var(--muted-foreground) / 0.4)'
                      : 'hsl(142 76% 36% / 0.7)'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm bg-muted-foreground/40" />
            Before
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm bg-green-600/70" />
            After
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
