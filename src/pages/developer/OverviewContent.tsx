import { useDevOverview, useDevSessions, useDevRecommendations, useDeveloperProfile } from '@/hooks/useDeveloper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import {
  DollarSign, Activity, Cpu, Lightbulb, AlertCircle, BarChart2, Gauge, ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DaemonStatusBanner from '@/components/dev/DaemonStatusBanner';
import EfficiencyScoreBadge from '@/components/dev/EfficiencyScoreBadge';
import CreditProjectionBar from '@/components/dev/CreditProjectionBar';

export default function OverviewContent() {
  const { data, loading, error, refetch } = useDevOverview();
  const { data: profile } = useDeveloperProfile();
  const { data: recentSessions, loading: sessionsLoading } = useDevSessions({ days: 7, page_size: 5 });
  const { data: recs, loading: recsLoading } = useDevRecommendations('active');
  const navigate = useNavigate();

  if (loading) return <OverviewSkeleton />;
  if (error) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-500">
        <AlertCircle className="h-4 w-4 shrink-0" />
        Failed to load overview.
        <button onClick={refetch} className="underline cursor-pointer hover:text-red-600">
          Retry
        </button>
      </div>
    );
  }
  if (!data) return null;

  const kpis = [
    { title: 'Cost This Week', value: `$${data.total_cost_usd_week.toFixed(2)}`, icon: DollarSign },
    { title: 'Sessions', value: data.total_sessions_week.toLocaleString(), icon: Activity },
    { title: 'Tokens Used', value: (data.total_tokens_week / 1000).toFixed(1) + 'K', icon: Cpu },
    {
      title: 'Efficiency Score',
      value: data.avg_efficiency_score !== null ? data.avg_efficiency_score.toFixed(0) : '—',
      icon: Gauge,
    },
    {
      title: 'Cache Hit Rate',
      value: data.overall_cache_hit_rate !== null
        ? (data.overall_cache_hit_rate * 100).toFixed(1) + '%'
        : '—',
      icon: BarChart2,
    },
    { title: 'Active Recommendations', value: data.active_recommendation_count, icon: Lightbulb },
  ];

  const topThreeRecs = recs.slice(0, 3);

  return (
    <div className="space-y-6">
      <DaemonStatusBanner profile={profile} />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <kpi.icon className="h-3.5 w-3.5" />
                {kpi.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <span className="text-2xl font-bold tabular-nums">{kpi.value}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Credit projection */}
      {(data.quota_used_pct !== null || data.credit_projection !== null) && (
        <Card>
          <CardContent className="pt-4">
            <CreditProjectionBar
              quotaUsedPct={data.quota_used_pct}
              projection={data.credit_projection}
            />
          </CardContent>
        </Card>
      )}

      {/* Recent sessions + Top recommendations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent sessions */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              Recent Sessions
              <Button variant="ghost" size="sm" onClick={() => navigate('/developer/sessions')}>
                View all <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sessionsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
              </div>
            ) : recentSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No sessions in the last 7 days</p>
            ) : (
              <div className="divide-y">
                {recentSessions.slice(0, 5).map((s) => (
                  <div
                    key={s.session_id}
                    className="flex items-center gap-2 py-2 text-sm cursor-pointer hover:bg-muted/50 rounded transition-colors duration-150 px-1"
                    onClick={() => navigate(`/developer/sessions?id=${s.session_id}`)}
                  >
                    <Badge variant="outline" className="text-xs shrink-0 capitalize">
                      {s.tool_name.replace('_', ' ')}
                    </Badge>
                    <span className="truncate text-xs text-muted-foreground flex-1">
                      {(s.git_branch || s.project || 'Unknown').slice(0, 20)}
                    </span>
                    <EfficiencyScoreBadge score={s.efficiency_score} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top recommendations */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              Top Recommendations
              <Button variant="ghost" size="sm" onClick={() => navigate('/developer/recommendations')}>
                View all <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
              </div>
            ) : topThreeRecs.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No active recommendations</p>
            ) : (
              <div className="divide-y">
                {topThreeRecs.map((rec) => (
                  <div key={rec.id} className="py-2">
                    <p className="text-xs font-medium">{rec.title}</p>
                    <p className="text-xs text-muted-foreground">{rec.rule_code}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Spark chart: daily cost */}
      {data.daily_cost_usd.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Daily Cost — Last 7 Days</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={data.daily_cost_usd} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} width={40} />
                <Tooltip formatter={(v: number) => [`$${v.toFixed(3)}`, 'Cost']} />
                <Bar dataKey="cost_usd" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Tool breakdown */}
      {data.tool_breakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Tool Breakdown — This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {data.tool_breakdown.map((t) => (
                <div key={t.tool_name} className="flex items-center justify-between py-2 text-sm">
                  <span className="capitalize">{t.tool_name.replace('_', ' ')}</span>
                  <div className="flex gap-4 text-muted-foreground text-xs tabular-nums">
                    <span>{t.sessions} sessions</span>
                    <span>${t.cost_usd.toFixed(3)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active tools */}
      {data.active_tools.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.active_tools.map((t) => (
            <Badge key={t} variant="secondary">
              {t.replace('_', ' ')}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-4 w-24 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
