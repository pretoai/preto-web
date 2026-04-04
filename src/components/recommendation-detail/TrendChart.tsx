import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getRecommendationTrend } from '@/services/api';
import type { TrendPoint } from '@/services/api';

interface TrendChartProps {
  recommendationId: string | number;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function TrendChart({ recommendationId }: TrendChartProps) {
  const [points, setPoints] = useState<TrendPoint[]>([]);
  const [metricLabel, setMetricLabel] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getRecommendationTrend(recommendationId)
      .then((res) => {
        if (cancelled) return;
        setPoints(res.points);
        setMetricLabel(res.metric_label);
      })
      .catch(() => {
        if (!cancelled) setPoints([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [recommendationId]);

  // Derive a short unit suffix from the metric label for axis + tooltip formatting
  const isPercent = metricLabel.includes('%');
  const isCurrency = metricLabel.includes('$');

  function formatYTick(v: number) {
    if (isPercent) return `${v}%`;
    if (isCurrency) return `$${v}`;
    return String(v);
  }

  const chartData = points.map((p) => ({ date: formatDate(p.date), value: p.value }));
  const hasData = points.some((p) => p.value > 0);

  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">30-Day Trend</CardTitle>
        <CardDescription>{metricLabel || 'Loading...'}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[200px] w-full" />
        ) : !hasData ? (
          <div className="h-[200px] flex flex-col items-center justify-center gap-1 text-sm text-muted-foreground">
            <p>No cost data recorded yet for this recommendation.</p>
            <p className="text-xs">Trend builds as proxy traffic is logged — check back in 24–48 hours.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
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
                width={52}
                tickFormatter={formatYTick}
              />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px',
                  fontSize: 12,
                }}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
                formatter={(v: number) => [formatYTick(v), metricLabel]}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#trendGradient)"
                dot={false}
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
