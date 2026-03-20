import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Activity, Zap, Lightbulb, Clock, Tag, Wrench, X, AlertTriangle, PiggyBank, Shuffle } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell, Pie, PieChart, Bar, BarChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useDashboard } from '@/hooks/useDashboard';
import { getUsageByModel, getUsageByFeature, getRecommendations, getRequests, generateRecommendations, getBillingInfo, getDashboardSavings } from '@/services/api';
import { DashboardKPISkeleton, ChartSkeleton } from '@/components/common/SkeletonLoader';
import ErrorMessage from '@/components/common/ErrorMessage';
import FilterBanner from '@/components/dashboard/FilterBanner';
import KPICards from '@/components/dashboard/KPICards';
import FinishSetupBanner from '@/components/dashboard/FinishSetupBanner';
import RequestDetailSlideOver from '@/components/RequestDetailSlideOver';

type DateRangePreset = 'today' | '7d' | 'month' | '30d' | 'last-month';

function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateRangeParams(range: DateRangePreset): { start: string; end: string } {
  const now = new Date();

  switch (range) {
    case 'today':
      return { start: toLocalDateStr(now), end: toLocalDateStr(now) };
    case '7d': {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      return { start: toLocalDateStr(start), end: toLocalDateStr(now) };
    }
    case 'month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: toLocalDateStr(start), end: toLocalDateStr(now) };
    }
    case '30d': {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return { start: toLocalDateStr(start), end: toLocalDateStr(now) };
    }
    case 'last-month': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: toLocalDateStr(start), end: toLocalDateStr(end) };
    }
  }
}

export default function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRange = (searchParams.get('range') as DateRangePreset) || 'month';
  const [dateRange, setDateRange] = useState<DateRangePreset>(initialRange);
  const [showBanner, setShowBanner] = useState(true);
  const [modelFilter, setModelFilter] = useState<string | null>(null);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [showSlideOver, setShowSlideOver] = useState(false);
  const [modelBreakdown, setModelBreakdown] = useState<any[]>([]);
  const [featureBreakdown, setFeatureBreakdown] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recentRequests, setRecentRequests] = useState<any[]>([]);
  const [dailySpend, setDailySpend] = useState<any[]>([]);
  const [generatingRecs, setGeneratingRecs] = useState(false);
  const [billingInfo, setBillingInfo] = useState<{ usage: number; limit: number; plan: string } | null>(null);
  const [savings, setSavings] = useState<{ total_usd: number; this_month_usd: number; routing_usd: number; caching_usd: number; recommendation_usd: number; routed_requests_today: number } | null>(null);

  const { onboardingComplete } = useAuth();
  const navigate = useNavigate();
  const ph = usePostHog();

  const { start: startDate, end: endDate } = getDateRangeParams(dateRange);

  // Sync date range to URL
  const handleDateRangeChange = useCallback((range: DateRangePreset) => {
    setDateRange(range);
    ph?.capture(Events.DASHBOARD_DATE_RANGE_CHANGED, { date_range: range });
    const { start, end } = getDateRangeParams(range);
    setSearchParams({ range, from: start, to: end }, { replace: true });
  }, [setSearchParams, ph]);

  // Fetch KPI data with model filter and date range
  const { data: kpiData, loading, error, refetch } = useDashboard({
    startDate,
    endDate,
    modelFilter: modelFilter || undefined,
  });

  // Fetch billing info for plan limit banner
  useEffect(() => {
    getBillingInfo().then((info) => setBillingInfo({
      usage: info.usage,
      limit: info.limit,
      plan: info.plan,
    })).catch(() => {});
  }, []);

  // Fetch savings summary for hero card
  useEffect(() => {
    getDashboardSavings().then((data) => setSavings(data)).catch(() => {});
  }, []);

  // Fetch additional dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [models, features, recs, requests] = await Promise.all([
          getUsageByModel({ start_date: startDate, end_date: endDate }),
          getUsageByFeature({ start_date: startDate, end_date: endDate }),
          getRecommendations('active'),
          getRequests({
            limit: 5,
            start_date: startDate,
            end_date: endDate,
          }),
        ]);

        setModelBreakdown(models);
        setFeatureBreakdown(features);
        setRecommendations(recs || []);
        setRecentRequests(requests.items || []);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      }
    };

    fetchDashboardData();
  }, [modelFilter, startDate, endDate]);

  // Interactive click handlers
  const handleModelClick = (modelName: string) => {
    ph?.capture(Events.DASHBOARD_MODEL_FILTER_CHANGED, { model: modelName });
    setModelFilter(modelName);
    refetch();
  };

  const handleFeatureClick = (featureName: string) => {
    navigate(`/usage?view=feature&feature=${featureName}`);
  };

  const handleRecommendationClick = (recId: string) => {
    navigate(`/recommendations/${recId}`);
  };

  const handleRequestClick = (requestId: string) => {
    ph?.capture(Events.DASHBOARD_REQUEST_DETAIL_OPENED, { request_id: requestId });
    setSelectedRequestId(requestId);
    setShowSlideOver(true);
  };

  const handleGenerateRecommendations = async () => {
    ph?.capture(Events.DASHBOARD_GENERATE_RECOMMENDATIONS_CLICKED);
    setGeneratingRecs(true);
    try {
      await generateRecommendations();
      const recs = await getRecommendations('active');
      setRecommendations(recs || []);
    } catch (err) {
      console.error('Error generating recommendations:', err);
    } finally {
      setGeneratingRecs(false);
    }
  };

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

  const formatPercentage = (num: number) => {
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(1)}%`;
  };

  const CHART_COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <AppLayout>
      {/* Plan Limit Banner - non-dismissible, shown at top above page content */}
      {billingInfo && billingInfo.limit > 0 && billingInfo.usage >= billingInfo.limit && (
        <div className="bg-red-600 text-white px-6 py-3 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium flex-1">
            You've reached your plan limit ({billingInfo.usage.toLocaleString()} / {billingInfo.limit.toLocaleString()} requests). Upgrade your plan to continue proxying requests.
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="bg-white text-red-600 hover:bg-red-50 shrink-0"
            onClick={() => navigate('/settings/billing')}
          >
            Upgrade Plan
          </Button>
        </div>
      )}

      <div className="p-6 space-y-6">
        {/* Finish Setup Banner */}
        {!onboardingComplete && showBanner && (
          <FinishSetupBanner onDismiss={() => setShowBanner(false)} />
        )}

        {/* Filter Banner */}
        {modelFilter && (
          <FilterBanner
            filterType="Model"
            filterValue={modelFilter}
            onClear={() => {
              setModelFilter(null);
              refetch();
            }}
          />
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Monitor your AI API costs and usage</p>
          </div>
          <Select value={dateRange} onValueChange={(v) => handleDateRangeChange(v as DateRangePreset)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="last-month">Last Month</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Money Saved Hero Card */}
        <Card className="border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900/40 rounded-lg">
                  <PiggyBank className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400">Money Saved</p>
                  {savings && savings.total_usd > 0 ? (
                    <p className="text-3xl font-bold text-green-800 dark:text-green-300">{formatCurrency(savings.total_usd)}</p>
                  ) : (
                    <p className="text-sm text-green-600 dark:text-green-500 mt-1">Implement a recommendation to start tracking savings</p>
                  )}
                </div>
              </div>
              {savings && savings.total_usd > 0 && (
                <div className="text-right text-sm text-green-700 dark:text-green-400 space-y-1">
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">This month:</span>
                    <span className="font-semibold">{formatCurrency(savings.this_month_usd)}</span>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">Routing:</span>
                    <span>{formatCurrency(savings.routing_usd)}</span>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">Caching:</span>
                    <span>{formatCurrency(savings.caching_usd)}</span>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">Recommendations:</span>
                    <span>{formatCurrency(savings.recommendation_usd)}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Routing Activity Card */}
        {savings && (savings.routed_requests_today > 0 || savings.routing_usd > 0) && (
          <Card className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg">
                    <Shuffle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-700 dark:text-blue-400">Routing Activity</p>
                    <p className="text-2xl font-bold text-blue-800 dark:text-blue-300">
                      {savings.routed_requests_today.toLocaleString()} <span className="text-sm font-normal">requests routed today</span>
                    </p>
                  </div>
                </div>
                <div className="text-right text-sm space-y-1">
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">Routing savings:</span>
                    <span className="font-semibold text-blue-700 dark:text-blue-400">{formatCurrency(savings.routing_usd)}</span>
                  </div>
                  <Button variant="link" className="text-blue-600 dark:text-blue-400 p-0 h-auto text-xs" onClick={() => navigate('/settings/routing')}>
                    Configure routing
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* KPI Cards */}
        {loading && <DashboardKPISkeleton />}
        {error && <ErrorMessage message={error.message} onRetry={refetch} />}
        {kpiData && !loading && !error && <KPICards data={kpiData} />}

        {/* Spend Over Time - Full Width */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle>Spend Over Time</CardTitle>
            <CardDescription>Daily cost breakdown by model</CardDescription>
          </CardHeader>
          <CardContent>
            {dailySpend.length > 0 ? (
              <ChartContainer
                config={{
                  spend: {
                    label: 'Spend',
                    color: 'hsl(var(--chart-1))',
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailySpend}>
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      stroke="hsl(var(--gray-400))"
                      fontSize={12}
                    />
                    <YAxis
                      tickFormatter={(value) => `$${value.toFixed(2)}`}
                      stroke="hsl(var(--gray-400))"
                      fontSize={12}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    {Object.keys(dailySpend[0] || {}).filter(k => k !== 'date').map((model, idx) => (
                      <Area
                        key={model}
                        type="monotone"
                        dataKey={model}
                        stackId="1"
                        stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        fillOpacity={0.6}
                      />
                    ))}
                  </AreaChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Charts Row - Cost by Model and Cost by Feature */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost by Model */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Cost by Model</CardTitle>
              <CardDescription>Spend distribution across AI models</CardDescription>
            </CardHeader>
            <CardContent>
              {modelBreakdown.length > 0 ? (() => {
                const allCostsZero = modelBreakdown.every(m => m.cost === 0);
                const pieDataKey = allCostsZero ? 'requests' : 'cost';
                const totalRequests = modelBreakdown.reduce((s, m) => s + m.requests, 0);
                return (
                  <div className="flex flex-col items-center">
                    <ChartContainer
                      config={{
                        cost: { label: 'Cost', color: 'hsl(var(--chart-1))' },
                      }}
                      className="h-[260px] w-full"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={modelBreakdown}
                            dataKey={pieDataKey}
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={90}
                            label={(entry) => allCostsZero
                              ? `${entry.name}: ${totalRequests > 0 ? ((entry.requests / totalRequests) * 100).toFixed(1) : '0'}%`
                              : `${entry.name}: ${entry.percentage ? entry.percentage.toFixed(1) : '0'}%`
                            }
                            onClick={(data) => handleModelClick(data.name)}
                          >
                            {modelBreakdown.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={CHART_COLORS[index % CHART_COLORS.length]}
                                className="cursor-pointer hover:opacity-80"
                                onClick={() => handleModelClick(entry.name)}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => allCostsZero ? `${value.toLocaleString()} reqs` : formatCurrency(value)} />
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                    {allCostsZero && (
                      <p className="text-xs text-muted-foreground mt-1">Showing request distribution (cost data unavailable)</p>
                    )}
                  </div>
                );
              })() : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cost by Feature */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Cost by Feature</CardTitle>
              <CardDescription>Spend breakdown by feature tag</CardDescription>
            </CardHeader>
            <CardContent>
              {featureBreakdown.length > 0 ? (
                <ChartContainer
                  config={{
                    cost: {
                      label: 'Cost',
                      color: 'hsl(var(--chart-2))',
                    },
                  }}
                  className="h-[300px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={featureBreakdown} layout="vertical">
                      <XAxis type="number" tickFormatter={(value) => `$${value.toFixed(2)}`} stroke="hsl(var(--gray-400))" fontSize={12} />
                      <YAxis type="category" dataKey="name" stroke="hsl(var(--gray-400))" fontSize={12} width={100} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar
                        dataKey="cost"
                        fill="hsl(var(--chart-2))"
                        radius={[0, 4, 4, 0]}
                        onClick={(data) => handleFeatureClick(data.name)}
                        className="cursor-pointer"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-center px-4">
                  <Tag className="w-12 h-12 text-muted-foreground/40 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Tag your requests to see cost by feature</h3>
                  <p className="text-sm text-muted-foreground">Add the X-Preto-Feature header to your API requests</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Recommendations */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Top Recommendations</CardTitle>
              <CardDescription>High-impact cost optimization opportunities</CardDescription>
            </CardHeader>
            <CardContent>
              {recommendations.length > 0 ? (
                <div className="space-y-4">
                  {recommendations.map((rec) => (
                    <div key={rec.id} className="p-4 rounded-lg border border-border hover:border-brand-primary transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <Badge
                              variant={rec.severity === 'high' ? 'destructive' : rec.severity === 'medium' ? 'default' : 'secondary'}
                              className={
                                rec.severity === 'high' ? 'bg-danger text-white' :
                                rec.severity === 'medium' ? 'bg-warning text-white' :
                                'bg-info text-white'
                              }
                            >
                              {rec.severity}
                            </Badge>
                            <span className="text-sm font-semibold text-foreground">{rec.title}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{rec.description}</p>
                        </div>
                        <div className="text-right ml-4">
                          {rec.monthly_savings > 0 ? (
                            <>
                              <p className="text-lg font-bold text-success">{formatCurrency(rec.monthly_savings)}</p>
                              <p className="text-xs text-muted-foreground">per month</p>
                            </>
                          ) : (
                            <p className="text-xs text-muted-foreground italic">Cost data N/A</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full" asChild>
                    <a href="/recommendations">View All Recommendations</a>
                  </Button>
                </div>
              ) : (
                <div className="py-8 text-center text-gray-500">
                  <Lightbulb className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
                  <p className="font-semibold text-foreground mb-2">No recommendations yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Analyze your usage to discover cost optimization opportunities</p>
                  <Button
                    size="sm"
                    onClick={handleGenerateRecommendations}
                    disabled={generatingRecs}
                  >
                    {generatingRecs ? 'Analyzing...' : 'Analyze Usage'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest API requests</CardDescription>
            </CardHeader>
            <CardContent>
              {recentRequests.length > 0 ? (
                <div className="space-y-3">
                  {recentRequests.map((req) => (
                    <div key={req.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-brand-primary transition-colors">
                      <div className="flex items-center space-x-3">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{req.model}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(req.timestamp).toLocaleTimeString()} • {req.input_tokens + req.output_tokens} tokens
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-foreground">{formatCurrency(req.cost)}</p>
                        {req.feature && (
                          <Badge variant="secondary" className="text-xs mt-1">
                            {req.feature}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full" asChild>
                    <a href="/logs">View All Logs</a>
                  </Button>
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  No requests yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
