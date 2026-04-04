import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { getAffectedRequests, buildLogsFilter } from '@/services/api';
import type { Recommendation } from '@/types/types';

interface AffectedRequestsProps {
  recommendation: Recommendation;
}

function formatCost(cents: number) {
  return `$${(cents / 100).toFixed(4)}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function StatusBadge({ status }: { status: number }) {
  const isError = status >= 400;
  return (
    <Badge className={isError ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400' : 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400'}>
      {status}
    </Badge>
  );
}

export default function AffectedRequests({ recommendation }: AffectedRequestsProps) {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAffectedRequests(recommendation)
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res) ? res : (res as any).logs ?? (res as any).items ?? [];
        const count = (res as any).total ?? items.length;
        setRequests(items.slice(0, 5));
        setTotal(count);
      })
      .catch(() => {
        if (!cancelled) setRequests([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [recommendation.id]);

  const handleViewAll = () => {
    const filter = buildLogsFilter(recommendation);
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([k, v]) => {
      if (k !== 'limit') params.set(k, String(v));
    });
    const today = new Date().toISOString().split('T')[0];
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    params.set('start_date', sevenDaysAgo);
    params.set('end_date', today);
    navigate(`/logs?${params.toString()}`);
  };

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Affected Requests</CardTitle>
            <CardDescription>
              {loading ? 'Loading...' : total !== null && total > 0 ? `${total.toLocaleString()} matching requests in the last 30 days` : 'Recent requests matching this recommendation'}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleViewAll}>
            View all in Logs
            <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-sm text-muted-foreground">
              No matching requests in the last 30 days. The recommendation was generated from a longer historical window.
            </p>
            <Button variant="outline" size="sm" onClick={handleViewAll}>
              Search all logs
              <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Tokens</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Feature</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((req: any, i: number) => (
                <TableRow key={req.request_id || i}>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {req.timestamp ? formatTime(req.timestamp) : '—'}
                  </TableCell>
                  <TableCell className="text-xs font-mono max-w-[120px] truncate">
                    {req.model || '—'}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {req.prompt_tokens != null ? `${req.prompt_tokens}↑` : ''}{req.completion_tokens != null ? ` ${req.completion_tokens}↓` : ''}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {req.total_cost_cents != null ? formatCost(req.total_cost_cents) : '—'}
                  </TableCell>
                  <TableCell className="text-xs max-w-[80px] truncate text-muted-foreground">
                    {req.feature || '—'}
                  </TableCell>
                  <TableCell>
                    {req.status_code != null ? <StatusBadge status={req.status_code} /> : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
