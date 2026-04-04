import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { getRecommendationBreakdown, buildLogsFilter } from '@/services/api';
import type { BreakdownRow, BreakdownResponse } from '@/services/api';
import type { Recommendation } from '@/types/types';

interface ImpactBreakdownProps {
  recommendation: Recommendation;
}

function formatCost(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

interface DimensionTableProps {
  rows: BreakdownRow[];
  dimKey: string;
  recommendation: Recommendation;
}

function DimensionTable({ rows, dimKey, recommendation }: DimensionTableProps) {
  const navigate = useNavigate();

  if (rows.length === 0) {
    return (
      <div className="text-center py-4 space-y-1">
        <p className="text-sm text-muted-foreground">No breakdown data for this dimension in the selected period.</p>
        <button
          className="text-xs text-primary underline-offset-2 hover:underline"
          onClick={() => {
            const filter = buildLogsFilter(recommendation);
            const params = new URLSearchParams();
            Object.entries(filter).forEach(([k, v]) => { if (k !== 'limit') params.set(k, String(v)); });
            navigate(`/logs?${params.toString()}`);
          }}
        >
          View Request Logs →
        </button>
      </div>
    );
  }

  const handleRowClick = (label: string) => {
    const filter = buildLogsFilter(recommendation);
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([k, v]) => {
      if (k !== 'limit') params.set(k, String(v));
    });
    if (dimKey === 'feature') params.set('feature', label);
    else if (dimKey === 'model') params.set('model', label);
    else if (dimKey === 'user') params.set('end_user_id', label);
    else if (dimKey === 'api_key') params.set('api_key_id', label);
    navigate(`/logs?${params.toString()}`);
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Label</TableHead>
          <TableHead className="text-right">Requests</TableHead>
          <TableHead className="text-right">Cost</TableHead>
          <TableHead className="text-right">Share</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, i) => (
          <TableRow
            key={i}
            className="cursor-pointer hover:bg-muted/50"
            onClick={() => handleRowClick(row.label)}
          >
            <TableCell className="text-xs font-mono max-w-[200px] truncate">{row.label}</TableCell>
            <TableCell className="text-xs tabular-nums text-right">{row.request_count.toLocaleString()}</TableCell>
            <TableCell className="text-xs tabular-nums text-right">{formatCost(row.cost_cents)}</TableCell>
            <TableCell className="text-xs tabular-nums text-right">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                  <span
                    className="block h-full rounded-full bg-primary/70"
                    style={{ width: `${row.pct}%` }}
                  />
                </span>
                {row.pct}%
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function ImpactBreakdown({ recommendation }: ImpactBreakdownProps) {
  const [data, setData] = useState<BreakdownResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getRecommendationBreakdown(recommendation.id)
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => { if (!cancelled) setData(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [recommendation.id]);

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Impact Breakdown</CardTitle>
        <CardDescription>Top 10 contributors by cost — click a row to filter logs</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
          </div>
        ) : (
          <Tabs defaultValue="feature">
            <TabsList className="mb-3">
              <TabsTrigger value="feature">By Feature</TabsTrigger>
              <TabsTrigger value="model">By Model</TabsTrigger>
              <TabsTrigger value="user">By User</TabsTrigger>
              <TabsTrigger value="api_key">By API Key</TabsTrigger>
            </TabsList>
            <TabsContent value="feature">
              <DimensionTable rows={data?.by_feature ?? []} dimKey="feature" recommendation={recommendation} />
            </TabsContent>
            <TabsContent value="model">
              <DimensionTable rows={data?.by_model ?? []} dimKey="model" recommendation={recommendation} />
            </TabsContent>
            <TabsContent value="user">
              <DimensionTable rows={data?.by_user ?? []} dimKey="user" recommendation={recommendation} />
            </TabsContent>
            <TabsContent value="api_key">
              <DimensionTable rows={data?.by_api_key ?? []} dimKey="api_key" recommendation={recommendation} />
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
