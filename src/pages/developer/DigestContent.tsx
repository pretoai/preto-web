import { useDevDigest } from '@/hooks/useDeveloper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { DevDigestResponse } from '@/types/developer';

export default function DigestContent() {
  const { data, loading, error } = useDevDigest();

  if (loading) return <Skeleton className="h-60 w-full" />;
  if (error) return <p className="text-sm text-red-500">Failed to load digest: {error.message}</p>;
  if (!data) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        <p>Your first weekly digest will appear here after Monday 06:00 UTC.</p>
        <p className="mt-1">Keep coding — we're tracking your usage!</p>
      </div>
    );
  }

  return <DigestView digest={data} />;
}

function DigestView({ digest }: { digest: DevDigestResponse }) {
  const wowPct = digest.wow_change_pct;
  const WowIcon = wowPct === null ? Minus : wowPct > 0 ? TrendingUp : TrendingDown;
  const wowColor = wowPct === null ? 'text-muted-foreground' : wowPct > 0 ? 'text-red-500' : 'text-green-500';

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-medium">
          Week of {digest.week_start} → {digest.week_end}
        </h3>
        <div className={`flex items-center gap-1 text-sm ${wowColor}`}>
          <WowIcon className="h-4 w-4" />
          {wowPct !== null ? `${Math.abs(Number(wowPct)).toFixed(1)}% WoW` : 'First week'}
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Sessions', value: digest.total_sessions },
          { label: 'Turns', value: digest.total_turns },
          { label: 'Tokens', value: `${(digest.total_tokens / 1000).toFixed(1)}K` },
          { label: 'Cost', value: `$${Number(digest.total_cost_usd).toFixed(2)}` },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-4">
              <p className="text-2xl font-bold">{kpi.value}</p>
              <p className="text-xs text-muted-foreground">{kpi.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tool breakdown */}
      {Array.isArray(digest.tool_breakdown) && digest.tool_breakdown.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">By Tool</CardTitle></CardHeader>
          <CardContent>
            <div className="divide-y">
              {(digest.tool_breakdown as any[]).map((t: any) => (
                <div key={t.tool_name} className="flex justify-between py-2 text-sm">
                  <span className="capitalize">{t.tool_name?.replace('_', ' ')}</span>
                  <div className="flex gap-4 text-muted-foreground text-xs">
                    <span>{t.sessions} sessions</span>
                    <span>${t.cost_usd?.toFixed(3)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top recommendations */}
      {digest.top_recommendations.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Top Recommendations This Week</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {digest.top_recommendations.map((r: any) => (
                <li key={r.id} className="text-sm">
                  <span className="font-medium">{r.title}</span>
                  {r.estimated_savings_cents_monthly > 0 && (
                    <span className="text-xs text-green-600 ml-2">
                      ~${(r.estimated_savings_cents_monthly / 100).toFixed(0)}/mo savings
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
