import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, Tag, AlertTriangle, Bot, Mic } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUsage } from '@/hooks/useUsage';
import { exportUsageCSV, getAgentRuns, getAgentRunStats } from '@/services/api';
import { http } from '@/lib/http/client';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import EmptyState from '@/components/common/EmptyState';
import type { UsageBreakdown, DailySpend, AgentRunSummary, AgentRunStatsResponse } from '@/types';

type ViewType = 'model' | 'provider' | 'feature' | 'user' | 'day' | 'hour' | 'agent-run' | 'tts';

interface TtsBreakdownRow {
  provider: string;
  model: string;
  voice_id: string;
  total_chars: number;
  request_count: number;
  total_cost_cents: number;
  estimated_audio_seconds: number;
}

export default function UsageExplorer() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [activeTab, setActiveTab] = useState<ViewType>(
    (searchParams.get('view') as ViewType) || 'model'
  );
  const [isExporting, setIsExporting] = useState(false);
  const [showExportWarning, setShowExportWarning] = useState(false);
  const { toast } = useToast();
  const ph = usePostHog();

  // Calculate date range
  const getDateRange = () => {
    const endDate = new Date();
    const startDate = new Date();

    switch (dateRange) {
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
    }

    return {
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
    };
  };

  const { start_date, end_date } = getDateRange();

  // Fetch usage data (for non-agent-run, non-tts tabs)
  const { data, loading, error, refresh } = useUsage({
    view: (activeTab === 'agent-run' || activeTab === 'tts') ? 'model' : (activeTab as 'model' | 'provider' | 'feature' | 'user' | 'day' | 'hour'),
    startDate: start_date,
    endDate: end_date,
  });

  // Agent run state
  const [agentRuns, setAgentRuns] = useState<AgentRunSummary[]>([]);
  const [agentRunStats, setAgentRunStats] = useState<AgentRunStatsResponse | null>(null);
  const [agentRunLoading, setAgentRunLoading] = useState(false);
  const [agentRunError, setAgentRunError] = useState<Error | null>(null);

  // TTS state
  const [ttsData, setTtsData] = useState<TtsBreakdownRow[]>([]);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<Error | null>(null);

  useEffect(() => {
    if (activeTab !== 'tts') return;
    const fetchTts = async () => {
      try {
        setTtsLoading(true);
        setTtsError(null);
        const rows = await http.get<TtsBreakdownRow[]>(`/usage/tts?start_date=${start_date}&end_date=${end_date}`);
        setTtsData(rows);
      } catch (err) {
        setTtsError(err as Error);
      } finally {
        setTtsLoading(false);
      }
    };
    fetchTts();
  }, [activeTab, start_date, end_date]);

  useEffect(() => {
    if (activeTab !== 'agent-run') return;
    const fetchAgentRuns = async () => {
      try {
        setAgentRunLoading(true);
        setAgentRunError(null);
        const [runsRes, statsRes] = await Promise.all([
          getAgentRuns({ start_date, end_date, page: 1, page_size: 50 }),
          getAgentRunStats({ start_date, end_date }),
        ]);
        setAgentRuns(runsRes.runs);
        setAgentRunStats(statsRes);
      } catch (err) {
        setAgentRunError(err as Error);
      } finally {
        setAgentRunLoading(false);
      }
    };
    fetchAgentRuns();
  }, [activeTab, start_date, end_date]);

  // Update URL when tab changes
  useEffect(() => {
    setSearchParams({ view: activeTab });
    ph?.capture(Events.USAGE_TAB_CHANGED, { tab: activeTab });
  }, [activeTab, setSearchParams, ph]);

  // Handle feature filter from URL
  useEffect(() => {
    const feature = searchParams.get('feature');
    if (feature && activeTab !== 'feature') {
      setActiveTab('feature');
    }
  }, [searchParams]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const handleExportCSV = async () => {
    ph?.capture(Events.USAGE_CSV_EXPORTED, { tab: activeTab, date_range: dateRange });
    try {
      setIsExporting(true);

      // Call export API with current view and date range
      const csvBlob = await exportUsageCSV({
        view: activeTab,
        start_date,
        end_date,
      });

      // Trigger download
      const url = window.URL.createObjectURL(csvBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `preto-usage-${activeTab}-${dateRange}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: 'Export successful',
        description: `Exported ${activeTab} usage breakdown to CSV`,
      });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Failed to export usage data',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const renderBreakdownTable = (items: UsageBreakdown[]) => {
    if (loading) {
      return (
        <div className="py-12">
          <LoadingSpinner />
        </div>
      );
    }

    if (error) {
      return <ErrorMessage message={error.message} onRetry={refresh} />;
    }

    if (!items || items.length === 0) {
      return (
        <EmptyState
          icon={Tag}
          title={`No ${activeTab} data available`}
          description={
            activeTab === 'feature' || activeTab === 'user'
              ? `Add the X-Preto-${activeTab === 'feature' ? 'Feature' : 'User-Id'} header to your API requests to track ${activeTab} usage`
              : 'No usage data found for the selected period'
          }
          action={
            activeTab === 'feature' || activeTab === 'user'
              ? {
                  label: 'View Integration Guide →',
                  onClick: () => (window.location.href = '/onboarding/tags'),
                }
              : undefined
          }
        />
      );
    }

    const totalReqs = items.reduce((s, i) => s + i.requests, 0);
    const totalTokens = items.reduce((s, i) => s + i.tokens, 0);
    const totalCost = items.reduce((s, i) => s + i.cost, 0);

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{activeTab === 'model' ? 'Model' : activeTab === 'feature' ? 'Feature' : activeTab === 'user' ? 'User ID' : 'Date'}</TableHead>
            <TableHead className="text-right">Requests</TableHead>
            <TableHead className="text-right">Tokens</TableHead>
            <TableHead className="text-right">Cost</TableHead>
            <TableHead className="text-right">% of Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.name}>
              <TableCell className="font-medium">{item.name}</TableCell>
              <TableCell className="text-right">{formatNumber(item.requests)}</TableCell>
              <TableCell className="text-right">{formatNumber(item.tokens)}</TableCell>
              <TableCell className="text-right">{formatCurrency(item.cost)}</TableCell>
              <TableCell className="text-right">
                <Badge variant="secondary" className="bg-muted text-foreground">
                  {item.percentage?.toFixed(1) || '0.0'}%
                </Badge>
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="border-t-2 border-border bg-muted/50 font-semibold">
            <TableCell>Total</TableCell>
            <TableCell className="text-right">{formatNumber(totalReqs)}</TableCell>
            <TableCell className="text-right">{formatNumber(totalTokens)}</TableCell>
            <TableCell className="text-right">{formatCurrency(totalCost)}</TableCell>
            <TableCell className="text-right">
              <Badge variant="secondary" className="bg-muted text-foreground">100%</Badge>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
  };

  const renderDailyChart = (dailyData: DailySpend[]) => {
    if (loading) {
      return (
        <div className="h-[300px] flex items-center justify-center">
          <LoadingSpinner />
        </div>
      );
    }

    if (error) {
      return <ErrorMessage message={error.message} onRetry={refresh} />;
    }

    if (!dailyData || dailyData.length === 0) {
      return (
        <div className="h-[300px] flex items-center justify-center text-muted-foreground">
          No data available for the selected period
        </div>
      );
    }

    // Transform data to calculate total cost for each day
    const transformedData = dailyData.map((day) => {
      const { date, ...models } = day;
      const total = Object.values(models).reduce((sum, val) => sum + (typeof val === 'number' ? val : 0), 0);
      return { date, total_cost: total };
    });

    return (
      <ChartContainer
        config={{
          total_cost: {
            label: 'Cost',
            color: 'hsl(var(--chart-1))',
          },
        }}
        className="h-[300px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={transformedData}>
            <XAxis
              dataKey="date"
              tickFormatter={(value) =>
                new Date(value).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              }
              stroke="hsl(var(--gray-400))"
              fontSize={12}
            />
            <YAxis
              tickFormatter={(value) => `$${value.toFixed(2)}`}
              stroke="hsl(var(--gray-400))"
              fontSize={12}
            />
            <Tooltip content={<ChartTooltipContent />} />
            <Bar dataKey="total_cost" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    );
  };

  const renderHourlyChart = (hourlyData: any[]) => {
    if (loading) {
      return (
        <div className="h-[400px] flex items-center justify-center">
          <LoadingSpinner />
        </div>
      );
    }

    if (error) {
      return <ErrorMessage message={error.message} onRetry={refresh} />;
    }

    if (!hourlyData || hourlyData.length === 0) {
      return (
        <div className="h-[400px] flex items-center justify-center text-muted-foreground">
          No hourly data available
        </div>
      );
    }

    return (
      <ChartContainer
        config={{
          request_count: {
            label: 'Requests',
            color: 'hsl(var(--chart-1))',
          },
        }}
        className="h-[400px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={hourlyData}>
            <XAxis
              dataKey="hour"
              stroke="hsl(var(--gray-400))"
              fontSize={12}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis stroke="hsl(var(--gray-400))" fontSize={12} />
            <Tooltip content={<ChartTooltipContent />} />
            <Bar dataKey="request_count" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    );
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Usage Explorer</h1>
            <p className="text-muted-foreground mt-1">Analyze your AI API usage across dimensions</p>
          </div>
          <div className="flex items-center space-x-2">
            <Select value={dateRange} onValueChange={(v) => { setDateRange(v as typeof dateRange); ph?.capture(Events.USAGE_DATE_RANGE_CHANGED, { date_range: v }); }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={handleExportCSV}
              disabled={isExporting || loading || !data || data.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          </div>
        </div>

        {/* Context-aware insight */}
        {!loading && !error && data && Array.isArray(data) && data.length > 0 && (activeTab === 'model' || activeTab === 'feature' || activeTab === 'user') && (() => {
          const items = data as UsageBreakdown[];
          const totalCost = items.reduce((s, i) => s + i.cost, 0);
          const totalReqs = items.reduce((s, i) => s + i.requests, 0);
          const totalTokens = items.reduce((s, i) => s + i.tokens, 0);
          const top = items.length > 0 ? items.reduce((a, b) => b.cost > a.cost ? b : a, items[0]) : null;
          const topTokens = items.length > 0 ? items.reduce((a, b) => b.tokens > a.tokens ? b : a, items[0]) : null;

          const dimensionLabel = activeTab === 'model' ? 'models' : activeTab === 'feature' ? 'features' : 'users';
          const topInsight = top && totalCost > 0
            ? ` — ${top.name} drives ${top.percentage?.toFixed(0) || Math.round((top.cost / totalCost) * 100)}% of cost`
            : topTokens && totalTokens > 0
            ? ` — ${topTokens.name} uses ${Math.round((topTokens.tokens / totalTokens) * 100)}% of tokens`
            : '';

          return (
            <p className="text-sm text-muted-foreground">
              <span className="text-foreground font-medium">{items.length} {dimensionLabel}</span>
              {' · '}{formatNumber(totalReqs)} requests · {formatCurrency(totalCost)} spent
              {topInsight}
            </p>
          );
        })()}

        {/* Analysis Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ViewType)}>
          <TabsList className="inline-flex w-auto bg-muted">
            <TabsTrigger
              value="model"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              By Model
            </TabsTrigger>
            <TabsTrigger
              value="provider"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              By Provider
            </TabsTrigger>
            <TabsTrigger
              value="feature"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              By Feature
            </TabsTrigger>
            <TabsTrigger
              value="user"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              By User
            </TabsTrigger>
            <TabsTrigger
              value="day"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              By Day
            </TabsTrigger>
            <TabsTrigger
              value="hour"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              By Hour
            </TabsTrigger>
            <TabsTrigger
              value="agent-run"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              By Agent Run
            </TabsTrigger>
            <TabsTrigger
              value="tts"
              className="data-[state=active]:bg-background data-[state=active]:border-b-2 data-[state=active]:border-brand-primary"
            >
              TTS / Audio
            </TabsTrigger>
          </TabsList>

          {/* Model Tab */}
          <TabsContent value="model" className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Model Breakdown</CardTitle>
                <CardDescription>Detailed metrics by AI model</CardDescription>
              </CardHeader>
              <CardContent>{renderBreakdownTable(data as UsageBreakdown[])}</CardContent>
            </Card>
          </TabsContent>

          {/* Provider Tab */}
          <TabsContent value="provider" className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Provider Breakdown</CardTitle>
                <CardDescription>Cost and usage by AI provider (OpenAI, Anthropic, NVIDIA, etc.)</CardDescription>
              </CardHeader>
              <CardContent>{renderBreakdownTable(data as UsageBreakdown[])}</CardContent>
            </Card>
          </TabsContent>

          {/* Feature Tab */}
          <TabsContent value="feature" className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Feature Breakdown</CardTitle>
                <CardDescription>Cost allocation by feature tag</CardDescription>
              </CardHeader>
              <CardContent>{renderBreakdownTable(data as UsageBreakdown[])}</CardContent>
            </Card>
          </TabsContent>

          {/* User Tab */}
          <TabsContent value="user" className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>User Breakdown</CardTitle>
                <CardDescription>Per-user cost analysis</CardDescription>
              </CardHeader>
              <CardContent>{renderBreakdownTable(data as UsageBreakdown[])}</CardContent>
            </Card>
          </TabsContent>

          {/* Day Tab */}
          <TabsContent value="day">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Daily Usage</CardTitle>
                <CardDescription>Cost trends over time</CardDescription>
              </CardHeader>
              <CardContent>{renderDailyChart(data as DailySpend[])}</CardContent>
            </Card>
          </TabsContent>

          {/* Hour Tab */}
          <TabsContent value="hour">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Hourly Distribution</CardTitle>
                <CardDescription>Peak usage identification</CardDescription>
              </CardHeader>
              <CardContent>{renderHourlyChart(data as any[])}</CardContent>
            </Card>
          </TabsContent>

          {/* Agent Run Tab */}
          <TabsContent value="agent-run" className="space-y-6">
            {agentRunLoading ? (
              <div className="py-12"><LoadingSpinner /></div>
            ) : agentRunError ? (
              <ErrorMessage message={agentRunError.message} onRetry={() => setAgentRunError(null)} />
            ) : (
              <>
                {/* Stats Cards */}
                {agentRunStats && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="border-border">
                      <CardContent className="pt-6">
                        <p className="text-xs text-muted-foreground">Total Runs</p>
                        <p className="text-2xl font-bold text-foreground">{formatNumber(agentRunStats.total_runs)}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border">
                      <CardContent className="pt-6">
                        <p className="text-xs text-muted-foreground">Avg Cost</p>
                        <p className="text-2xl font-bold text-foreground">{formatCurrency(agentRunStats.avg_cost_cents / 100)}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border">
                      <CardContent className="pt-6">
                        <p className="text-xs text-muted-foreground">Median Cost</p>
                        <p className="text-2xl font-bold text-foreground">{formatCurrency(agentRunStats.median_cost_cents / 100)}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border">
                      <CardContent className="pt-6">
                        <p className="text-xs text-muted-foreground">P95 Cost</p>
                        <p className="text-2xl font-bold text-foreground">{formatCurrency(agentRunStats.p95_cost_cents / 100)}</p>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Runs Table */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle>Agent Runs</CardTitle>
                    <CardDescription>Individual agent run cost breakdown</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {agentRuns.length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Run ID</TableHead>
                            <TableHead>Feature</TableHead>
                            <TableHead className="text-right">Requests</TableHead>
                            <TableHead className="text-right">Cost</TableHead>
                            <TableHead>Models</TableHead>
                            <TableHead>Started</TableHead>
                            <TableHead className="text-right">Duration</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {agentRuns.map((run) => (
                            <TableRow key={run.agent_run_id}>
                              <TableCell className="font-mono text-xs">{run.agent_run_id.slice(0, 12)}...</TableCell>
                              <TableCell>
                                {run.feature_tag ? (
                                  <Badge variant="secondary" className="bg-muted text-foreground">{run.feature_tag}</Badge>
                                ) : (
                                  <span className="text-muted-foreground text-sm">—</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">{run.request_count}</TableCell>
                              <TableCell className="text-right font-mono">{formatCurrency(run.total_cost_cents / 100)}</TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {run.models_used.slice(0, 2).map((m) => (
                                    <Badge key={m} variant="outline" className="text-xs">{m}</Badge>
                                  ))}
                                  {run.models_used.length > 2 && (
                                    <Badge variant="outline" className="text-xs">+{run.models_used.length - 2}</Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-sm">
                                {new Date(run.started_at).toLocaleString()}
                              </TableCell>
                              <TableCell className="text-right text-sm">
                                {run.duration_ms ? `${(run.duration_ms / 1000).toFixed(1)}s` : '—'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    ) : (
                      <EmptyState
                        icon={Bot}
                        title="No agent runs found"
                        description="Send the X-Preto-Agent-Run-Id header with your API requests to track agent run costs"
                      />
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* TTS / Audio Tab */}
          <TabsContent value="tts" className="space-y-6">
            {ttsLoading ? (
              <div className="py-12"><LoadingSpinner /></div>
            ) : ttsError ? (
              <ErrorMessage message={ttsError.message} onRetry={() => setTtsError(null)} />
            ) : ttsData.length === 0 ? (
              <EmptyState
                icon={<Mic className="w-8 h-8 text-muted-foreground" />}
                title="No TTS usage found"
                description="TTS/Audio breakdown appears when you have ElevenLabs or Deepgram requests with character billing."
              />
            ) : (
              <Card className="border-border">
                <CardHeader>
                  <CardTitle>TTS / Audio Breakdown</CardTitle>
                  <CardDescription>Usage by provider, model, and voice</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Provider</TableHead>
                        <TableHead>Model</TableHead>
                        <TableHead>Voice</TableHead>
                        <TableHead className="text-right">Characters</TableHead>
                        <TableHead className="text-right">~Duration</TableHead>
                        <TableHead className="text-right">Requests</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ttsData.map((row, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium capitalize">{row.provider}</TableCell>
                          <TableCell className="font-mono text-xs">{row.model}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {row.voice_id || '—'}
                          </TableCell>
                          <TableCell className="text-right">{row.total_chars.toLocaleString()}</TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {row.estimated_audio_seconds >= 60
                              ? `${Math.round(row.estimated_audio_seconds / 60)}m`
                              : `${row.estimated_audio_seconds}s`}
                          </TableCell>
                          <TableCell className="text-right">{row.request_count.toLocaleString()}</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(row.total_cost_cents / 100)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
