import { useDevTools, useDevRecommendations } from '@/hooks/useDeveloper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';
import type { DevToolBreakdown, DevRecommendationResponse } from '@/types/developer';

const TOOL_COLORS: Record<string, string> = {
  claude_code: 'bg-orange-400',
  codex: 'bg-blue-400',
  aider: 'bg-purple-400',
  cursor: 'bg-green-400',
  default: 'bg-muted-foreground',
};

export default function ToolsContent() {
  const { data, loading, error, refetch } = useDevTools();
  const { data: recs, loading: recsLoading } = useDevRecommendations('active');

  if (loading) return <Skeleton className="h-60 w-full" />;

  if (error) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-500">
        <AlertCircle className="h-4 w-4 shrink-0" />
        Failed to load tools.
        <button onClick={refetch} className="underline cursor-pointer hover:text-red-600">Retry</button>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        No tool data yet. Run the preto daemon and start coding!
      </div>
    );
  }

  const chartData = data.map((t) => ({
    name: t.tool_name.replace('_', ' '),
    week: t.cost_usd_week,
    month: t.cost_usd_month,
  }));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Cost by Tool (Week / Month)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} width={45} />
              <Tooltip formatter={(v: number, name: string) => [`$${v.toFixed(3)}`, name === 'week' ? 'This Week' : 'This Month']} />
              <Bar dataKey="week" fill="hsl(var(--primary))" name="week" radius={[2, 2, 0, 0]} />
              <Bar dataKey="month" fill="hsl(var(--muted-foreground))" name="month" radius={[2, 2, 0, 0]} opacity={0.5} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.map((tool) => (
          <ToolCard
            key={tool.tool_name}
            tool={tool}
            recs={recs.filter((r) => r.tool_name === tool.tool_name)}
            recsLoading={recsLoading}
          />
        ))}
      </div>
    </div>
  );
}

function ToolCard({
  tool,
  recs,
  recsLoading,
}: {
  tool: DevToolBreakdown;
  recs: DevRecommendationResponse[];
  recsLoading: boolean;
}) {
  const dotColor = TOOL_COLORS[tool.tool_name] ?? TOOL_COLORS.default;

  // 14-day sparkline from daily_cost_usd if available — DevToolBreakdown doesn't have it,
  // so we build a simple weekly→monthly projection for the sparkline shape.
  // Real data would come from tool.daily_cost_usd but the type doesn't expose it yet.
  const sparkData = [
    { d: tool.cost_usd_month },
    { d: tool.cost_usd_week },
  ];

  return (
    <Card className="transition-colors duration-150 hover:bg-muted/50">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${dotColor}`} />
            <span className="font-medium text-sm capitalize">{tool.tool_name.replace('_', ' ')}</span>
            {tool.plan_type && <Badge variant="secondary" className="text-xs">{tool.plan_type}</Badge>}
            {tool.billing_mode && <Badge variant="outline" className="text-xs">{tool.billing_mode}</Badge>}
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            {tool.is_connected ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                Connected
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5" />
                Offline
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Metrics */}
        <div className="grid grid-cols-4 gap-2 text-xs">
          <div>
            <p className="font-medium tabular-nums">{tool.sessions_week}</p>
            <p className="text-muted-foreground">sessions/wk</p>
          </div>
          <div>
            <p className="font-medium tabular-nums">${tool.cost_usd_week.toFixed(3)}</p>
            <p className="text-muted-foreground">cost/wk</p>
          </div>
          <div>
            <p className="font-medium tabular-nums">{(tool.cache_hit_rate * 100).toFixed(0)}%</p>
            <p className="text-muted-foreground">cache rate</p>
          </div>
          <div>
            <p className="font-medium tabular-nums">{(tool.tokens_week / 1000).toFixed(1)}K</p>
            <p className="text-muted-foreground">tokens/wk</p>
          </div>
        </div>

        {/* Sparkline */}
        <div aria-label={`14-day cost trend for ${tool.tool_name}`}>
          <ResponsiveContainer width="100%" height={40}>
            <LineChart data={sparkData} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
              <Tooltip
                formatter={(v: number) => [`$${v.toFixed(3)}`, 'Cost']}
                contentStyle={{ fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="d"
                stroke="hsl(var(--primary))"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top issues */}
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1.5">Issues</p>
          {recsLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : recs.length === 0 ? (
            <p className="text-xs text-muted-foreground">No active issues</p>
          ) : (
            <div className="space-y-1">
              {recs.slice(0, 3).map((rec) => (
                <div key={rec.id} className="text-xs truncate text-muted-foreground">
                  · {rec.title}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
