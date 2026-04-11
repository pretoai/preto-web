import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDevSessions, useDevSessionDetail } from '@/hooks/useDeveloper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Cpu, DollarSign, Clock, AlertCircle } from 'lucide-react';
import type { DevSessionListItem, DevTurnDetail } from '@/types/developer';
import EfficiencyScoreBadge from '@/components/dev/EfficiencyScoreBadge';
import ContextWindowChart from '@/components/dev/ContextWindowChart';

type SortBy = 'time' | 'cost' | 'score';

export default function SessionsContent() {
  const [searchParams] = useSearchParams();
  const [tool, setTool] = useState<string>('');
  const [days, setDays] = useState(30);
  const [page, setPage] = useState(1);
  const [selectedSession, setSelectedSession] = useState<string | null>(
    searchParams.get('id') ?? null
  );
  const [sortBy, setSortBy] = useState<SortBy>('time');

  const { data: sessions, loading, error, refetch } = useDevSessions({
    tool: tool || undefined,
    days,
    page,
    page_size: 20,
  });

  const sortedSessions = useMemo(() => {
    const copy = [...sessions];
    if (sortBy === 'cost') return copy.sort((a, b) => b.total_cost_usd - a.total_cost_usd);
    if (sortBy === 'score') {
      return copy.sort((a, b) => {
        if (a.efficiency_score === null) return 1;
        if (b.efficiency_score === null) return -1;
        return a.efficiency_score - b.efficiency_score;
      });
    }
    return copy.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
  }, [sessions, sortBy]);

  if (selectedSession) {
    return (
      <SessionDetailView
        sessionId={selectedSession}
        onBack={() => setSelectedSession(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters + sort */}
      <div className="flex flex-wrap gap-3 items-center">
        <Select value={tool} onValueChange={(v) => { setTool(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All tools" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tools</SelectItem>
            <SelectItem value="claude_code">Claude Code</SelectItem>
            <SelectItem value="codex">Codex</SelectItem>
            <SelectItem value="aider">Aider</SelectItem>
          </SelectContent>
        </Select>
        <Select value={String(days)} onValueChange={(v) => { setDays(Number(v)); setPage(1); }}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>

        {/* Sort buttons */}
        <div className="flex gap-1 ml-auto">
          {(['time', 'cost', 'score'] as SortBy[]).map((s) => (
            <Button
              key={s}
              variant="outline"
              size="sm"
              className={sortBy === s ? 'bg-muted border-primary' : ''}
              onClick={() => setSortBy(s)}
            >
              {s === 'time' ? 'Newest' : s === 'cost' ? 'Costliest' : 'Worst score'}
            </Button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Failed to load sessions.
          <button onClick={refetch} className="underline cursor-pointer hover:text-red-600">Retry</button>
        </div>
      ) : loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : sortedSessions.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          No sessions found. Make sure the preto daemon is running.
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {sortedSessions.map((s) => (
            <SessionRow key={s.session_id} session={s} onClick={() => setSelectedSession(s.session_id)} />
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex gap-2 justify-end">
        <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
        <span className="text-sm self-center text-muted-foreground">Page {page}</span>
        <Button variant="outline" size="sm" disabled={sessions.length < 20} onClick={() => setPage(p => p + 1)}>Next</Button>
      </div>
    </div>
  );
}

function SessionRow({ session, onClick }: { session: DevSessionListItem; onClick: () => void }) {
  const duration = session.duration_seconds
    ? session.duration_seconds < 60
      ? `${session.duration_seconds}s`
      : `${Math.round(session.duration_seconds / 60)}m`
    : '—';

  const context = (session.git_branch || session.project || '').slice(0, 20);

  return (
    <button
      className="w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors"
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs shrink-0 capitalize">
              {session.tool_name.replace('_', ' ')}
            </Badge>
            {context && (
              <span className="text-xs text-muted-foreground truncate">{context}</span>
            )}
            {session.top_issues.slice(0, 2).map((issue) => (
              <span key={issue} className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {issue}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {new Date(session.started_at).toLocaleString()} · {session.total_turns} turns · {duration}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <EfficiencyScoreBadge score={session.efficiency_score} />
          <div className="flex gap-3 text-xs text-muted-foreground tabular-nums">
            <span className="flex items-center gap-1">
              <DollarSign className="h-3 w-3" />${session.total_cost_usd.toFixed(4)}
            </span>
            <span className="flex items-center gap-1">
              <Cpu className="h-3 w-3" />{(session.total_tokens / 1000).toFixed(1)}K
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

function computeIssues(turns: DevTurnDetail[], peak: number) {
  const issues: Array<{ label: string; color: string }> = [];

  const maxCtx = Math.max(...turns.map((t) => t.context_tokens_at_turn));
  if (peak > 0 && maxCtx / peak > 0.8) {
    issues.push({ label: 'Context bloat detected (>80% of window used)', color: 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300' });
  }

  const fileCounts: Record<string, number> = {};
  for (const t of turns) {
    for (const f of t.files_read) {
      fileCounts[f] = (fileCounts[f] ?? 0) + 1;
    }
  }
  const redundant = Object.entries(fileCounts).filter(([, c]) => c >= 3);
  if (redundant.length > 0) {
    issues.push({ label: `Redundant reads: ${redundant.length} file(s) read 3+ times`, color: 'border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-300' });
  }

  const largeOutput = turns.some((t) => t.output_tokens > 10000);
  if (largeOutput) {
    issues.push({ label: 'Large output turn detected (>10K tokens)', color: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-300' });
  }

  return issues;
}

function SessionDetailView({ sessionId, onBack }: { sessionId: string; onBack: () => void }) {
  const { data, loading, error, refetch } = useDevSessionDetail(sessionId);

  const issues = useMemo(
    () => (data ? computeIssues(data.turns, data.peak_context_tokens) : []),
    [data]
  );

  const fileTable = useMemo(() => {
    if (!data) return [];
    const counts: Record<string, number> = {};
    for (const f of data.all_files_read) {
      counts[f] = (counts[f] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([file, reads]) => ({ file, reads }))
      .sort((a, b) => b.reads - a.reads);
  }, [data]);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to sessions
      </Button>

      {error ? (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Failed to load session details.
          <button onClick={refetch} className="underline cursor-pointer hover:text-red-600">Retry</button>
        </div>
      ) : loading || !data ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-mono">{data.session_id}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-4 text-sm">
              <div><p className="text-muted-foreground text-xs">Tool</p><p className="capitalize">{data.tool_name.replace('_', ' ')}</p></div>
              <div><p className="text-muted-foreground text-xs">Turns</p><p className="tabular-nums">{data.total_turns}</p></div>
              <div><p className="text-muted-foreground text-xs">Cost</p><p className="tabular-nums">${data.total_cost_usd.toFixed(4)}</p></div>
              <div><p className="text-muted-foreground text-xs">Tokens</p><p className="tabular-nums">{data.total_tokens.toLocaleString()}</p></div>
              <div><p className="text-muted-foreground text-xs">Cache rate</p><p className="tabular-nums">{(data.cache_hit_rate * 100).toFixed(1)}%</p></div>
              <div><p className="text-muted-foreground text-xs">Peak context</p><p className="tabular-nums">{data.peak_context_tokens.toLocaleString()}</p></div>
            </CardContent>
          </Card>

          {/* Context window chart */}
          <Card>
            <CardContent className="pt-4">
              <ContextWindowChart turns={data.turns} peakContextTokens={data.peak_context_tokens} />
            </CardContent>
          </Card>

          {/* Computed issues */}
          {issues.length > 0 && (
            <div className="space-y-2">
              {issues.map((issue) => (
                <div key={issue.label} className={`rounded-lg border px-3 py-2 text-xs font-medium ${issue.color}`}>
                  {issue.label}
                </div>
              ))}
            </div>
          )}

          {/* Turns */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Turns</CardTitle></CardHeader>
            <CardContent>
              <div className="divide-y">
                {data.turns.map((t) => (
                  <div key={t.turn_number} className="py-2 text-xs">
                    <div className="flex justify-between mb-1">
                      <span className="font-medium">
                        Turn {t.turn_number} · {t.model}
                        {t.is_compaction && (
                          <span className="ml-2 text-orange-600 font-normal">compaction</span>
                        )}
                      </span>
                      <span className="text-muted-foreground tabular-nums">${t.cost_usd.toFixed(5)}</span>
                    </div>
                    <div className="flex gap-3 text-muted-foreground tabular-nums flex-wrap">
                      <span>{t.input_tokens.toLocaleString()}in / {t.output_tokens.toLocaleString()}out</span>
                      {t.cache_read_tokens > 0 && <span className="text-green-600">{t.cache_read_tokens.toLocaleString()} cache read</span>}
                      {t.files_read.length > 0 && <span>{t.files_read.length} files read</span>}
                      {t.files_written.length > 0 && <span>{t.files_written.length} files written</span>}
                      {t.commands_run.length > 0 && <span>{t.commands_run.length} commands</span>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* File access table */}
          {fileTable.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-sm">File Access</CardTitle></CardHeader>
              <CardContent>
                <div className="divide-y">
                  {fileTable.map(({ file, reads }) => (
                    <div key={file} className="flex items-center justify-between py-1.5 text-xs">
                      <span className="font-mono truncate max-w-[70%] text-muted-foreground">{file}</span>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span>{reads}×</span>
                        {reads >= 3 && <span className="text-orange-500" title="Redundant reads">⚠</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
