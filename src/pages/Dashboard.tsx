import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Activity, Zap, Lightbulb, Clock, Tag, Wrench, X, AlertTriangle, PiggyBank, Shuffle, Copy, CheckCircle, ArrowRight, Rocket, Gauge } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell, Pie, PieChart, Bar, BarChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useDashboard } from '@/hooks/useDashboard';
import { getUsageByModel, getUsageByFeature, getRecommendations, getRequests, generateRecommendations, getBillingInfo, getDashboardSavings, getBudgetSettings, getDailySpendByModel, getForecast, getBudgetProjection } from '@/services/api';
import { DashboardKPISkeleton, ChartCardSkeleton, RecommendationsSkeleton, ActivityFeedSkeleton } from '@/components/common/SkeletonLoader';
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
  const [showSavingsBanner, setShowSavingsBanner] = useState(
    () => localStorage.getItem('preto_dismiss_savings_banner') !== 'true'
  );
  const [modelFilter, setModelFilter] = useState<string | null>(null);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [showSlideOver, setShowSlideOver] = useState(false);
  const [modelBreakdown, setModelBreakdown] = useState<any[]>([]);
  const [featureBreakdown, setFeatureBreakdown] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recentRequests, setRecentRequests] = useState<any[]>([]);
  const [dailySpend, setDailySpend] = useState<any[]>([]);
  const [generatingRecs, setGeneratingRecs] = useState(false);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [billingInfo, setBillingInfo] = useState<{ usage: number; limit: number; plan: string } | null>(null);
  const [savings, setSavings] = useState<{ total_usd: number; this_month_usd: number; routing_usd: number; caching_usd: number; recommendation_usd: number; routed_requests_today: number } | null>(null);
  const [budgetStatus, setBudgetStatus] = useState<{ enforcement_mode: string; monthly_spend_cap: number | null; current_month_spend_usd: number } | null>(null);
  const [forecast, setForecast] = useState<{ dates: string[]; point: number[]; lower: number[]; upper: number[] } | null>(null);
  const [budgetProjection, setBudgetProjection] = useState<{ projected_monthly_spend: number | null; exhaustion_date: string | null } | null>(null);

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

  // Fetch budget settings for progress card and banners
  useEffect(() => {
    getBudgetSettings().then((data) => setBudgetStatus(data)).catch(() => {});
  }, []);

  // Fetch forecast and budget projection (mount-only, forward-looking)
  useEffect(() => {
    getForecast(30).then((res) => setForecast(res?.forecast ?? null)).catch(() => {});
    getBudgetProjection().then((res) => setBudgetProjection(res)).catch(() => {});
  }, []);

  // Fetch additional dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      setChartsLoading(true);
      try {
        const [models, features, recs, requests, dailyByModel] = await Promise.all([
          getUsageByModel({ start_date: startDate, end_date: endDate }),
          getUsageByFeature({ start_date: startDate, end_date: endDate }),
          getRecommendations('active'),
          getRequests({
            limit: 5,
            start_date: startDate,
            end_date: endDate,
          }),
          getDailySpendByModel({ start_date: startDate, end_date: endDate }),
        ]);

        setModelBreakdown(models);
        setFeatureBreakdown(features);
        setRecommendations(recs || []);
        setRecentRequests(requests.items || []);
        setDailySpend(dailyByModel || []);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setChartsLoading(false);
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
    navigate(`/logs?feature=${featureName}`);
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

  // Tableau 10 palette — perceptually distinct for charts
  const CHART_COLORS = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f', '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac'];

  // Merge historical spend with forecast for the Spend Over Time chart
  const chartData = useMemo(() => {
    const hist = dailySpend.map(d => ({ ...d }));
    if (!forecast || !forecast.dates.length) return hist;
    const todayStr = toLocalDateStr(new Date());
    forecast.dates.forEach((date, i) => {
      if (date > todayStr) {
        hist.push({ date, forecast: forecast.point[i] });
      }
    });
    return hist;
  }, [dailySpend, forecast]);
  const PROVIDER_COLORS: Record<string, string> = {
    openai: '#10b981',
    anthropic: '#8b5cf6',
    nvidia: '#3b82f6',
    elevenlabs: '#f59e0b',
    deepgram: '#ef4444',
    gemini: '#4285F4',
    google: '#4285F4',
  };
  const getProviderColor = (provider: string | undefined, index: number) =>
    PROVIDER_COLORS[(provider ?? '').toLowerCase()] ?? CHART_COLORS[index % CHART_COLORS.length];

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

        {/* Budget Status Banners — shown when budget enforcement is active */}
        {budgetStatus && budgetStatus.enforcement_mode !== 'none' && budgetStatus.monthly_spend_cap && (() => {
          const pct = budgetStatus.current_month_spend_usd / budgetStatus.monthly_spend_cap;
          const cap = budgetStatus.monthly_spend_cap;
          const spend = budgetStatus.current_month_spend_usd;
          const isHard = budgetStatus.enforcement_mode === 'hard';
          if (spend >= cap && isHard) {
            return (
              <div className="bg-red-600 text-white px-4 py-3 rounded-lg flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <p className="text-sm font-medium flex-1">
                  Monthly budget reached — new requests are being blocked. {formatCurrency(spend)} spent of {formatCurrency(cap)} cap.
                </p>
                <Button size="sm" variant="secondary" className="bg-white text-red-600 hover:bg-red-50 shrink-0" onClick={() => navigate('/settings/budget')}>
                  Adjust Budget
                </Button>
              </div>
            );
          }
          if (pct >= 0.9) {
            return (
              <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 px-4 py-3 rounded-lg flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0" />
                <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300 flex-1">
                  Approaching your {formatCurrency(cap)} monthly budget — {Math.round(pct * 100)}% used ({formatCurrency(spend)} spent).
                </p>
                <Button size="sm" variant="outline" className="border-yellow-400 text-yellow-700 hover:bg-yellow-100 shrink-0" onClick={() => navigate('/settings/budget')}>
                  View Budget
                </Button>
              </div>
            );
          }
          return null;
        })()}

        {/* Budget Forecast Intersection Callout */}
        {budgetProjection?.exhaustion_date && (
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <p className="text-sm text-amber-800 dark:text-amber-300 flex-1">
              At current rate, you'll hit your budget on{' '}
              <strong>{new Date(budgetProjection.exhaustion_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</strong>.
              Projected month-end spend: <strong>{budgetProjection.projected_monthly_spend != null ? `$${budgetProjection.projected_monthly_spend.toFixed(2)}` : '—'}</strong>.
            </p>
            <Button size="sm" variant="outline" className="border-amber-400 text-amber-700 hover:bg-amber-100 shrink-0" onClick={() => navigate('/settings/budget')}>
              Adjust Budget
            </Button>
          </div>
        )}

        {/* Hero Savings Banner */}
        {showSavingsBanner && (
        <Card className="border-green-200 dark:border-green-800 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 relative">
          <CardContent className="pt-6 pb-6">
            {savings && savings.total_usd > 0 ? (
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                {/* Left: Total savings */}
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 dark:bg-green-900/40 rounded-xl">
                    <PiggyBank className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Money Saved</p>
                    <p className="text-4xl font-bold text-green-800 dark:text-green-300">{formatCurrency(savings.total_usd)}</p>
                    <p className="text-sm text-green-600 dark:text-green-500">
                      {formatCurrency(savings.this_month_usd)} this month
                    </p>
                  </div>
                </div>
                {/* Right: Breakdown grid */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-white/60 dark:bg-white/5 rounded-lg">
                    <Shuffle className="w-5 h-5 text-green-600 dark:text-green-400 mx-auto mb-1" />
                    <p className="text-lg font-bold text-green-800 dark:text-green-300">{formatCurrency(savings.routing_usd)}</p>
                    <p className="text-xs text-green-600 dark:text-green-500">Routing</p>
                  </div>
                  <div className="text-center p-3 bg-white/60 dark:bg-white/5 rounded-lg">
                    <Zap className="w-5 h-5 text-green-600 dark:text-green-400 mx-auto mb-1" />
                    <p className="text-lg font-bold text-green-800 dark:text-green-300">{formatCurrency(savings.caching_usd)}</p>
                    <p className="text-xs text-green-600 dark:text-green-500">Caching</p>
                  </div>
                  <div className="text-center p-3 bg-white/60 dark:bg-white/5 rounded-lg">
                    <Lightbulb className="w-5 h-5 text-green-600 dark:text-green-400 mx-auto mb-1" />
                    <p className="text-lg font-bold text-green-800 dark:text-green-300">{formatCurrency(savings.recommendation_usd)}</p>
                    <p className="text-xs text-green-600 dark:text-green-500">Recommendations</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 dark:bg-green-900/40 rounded-xl">
                    <PiggyBank className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Start Saving</p>
                    <p className="text-lg font-semibold text-green-800 dark:text-green-300">Implement recommendations or enable auto-routing to reduce costs</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="border-green-300 text-green-700 hover:bg-green-100 dark:border-green-700 dark:text-green-400" onClick={() => navigate('/recommendations')}>
                    View Recommendations
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                  <Button className="bg-green-600 text-white hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600" onClick={() => navigate('/settings/routing')}>
                    Enable Auto-Routing
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
          {/* Dismiss button */}
          <button
            onClick={() => {
              setShowSavingsBanner(false);
              localStorage.setItem('preto_dismiss_savings_banner', 'true');
            }}
            className="absolute top-3 right-3 p-1 rounded-md text-green-600/60 hover:text-green-800 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
            aria-label="Dismiss banner"
          >
            <X className="w-4 h-4" />
          </button>
        </Card>
        )}

        {/* Routing Savings Card */}
        {savings && savings.routing_usd > 0 && (
          <Card className="border-0 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/40 rounded-xl">
                <Shuffle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">AI Routing Savings This Month</p>
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{formatCurrency(savings.routing_usd)}</p>
                {savings.total_usd > 0 && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                    {((savings.routing_usd / savings.total_usd) * 100).toFixed(0)}% of total savings
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Projected Month-End KPI Card */}
        {budgetProjection?.projected_monthly_spend != null && (
          <Card className="border-indigo-100 dark:border-indigo-900 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 rounded-lg">
                <TrendingUp className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Projected Month-End</p>
                <p className="text-xl font-bold text-indigo-700 dark:text-indigo-300">{formatCurrency(budgetProjection.projected_monthly_spend)}</p>
                <p className="text-xs text-muted-foreground">30-day AI cost forecast</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* KPI Cards */}
        {loading && <DashboardKPISkeleton />}
        {error && <ErrorMessage message={error.message} onRetry={refetch} />}

        {/* Zero State — show setup guide only when workspace has never had any requests */}
        {kpiData && !loading && !error && kpiData.all_time_requests === 0 && (
          <Card className="border-border">
            <CardContent className="pt-8 pb-8">
              <div className="max-w-lg mx-auto text-center space-y-6">
                <div className="w-16 h-16 rounded-full bg-brand-primary/10 flex items-center justify-center mx-auto">
                  <Rocket className="w-8 h-8 text-brand-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Start tracking your AI costs</h2>
                  <p className="text-muted-foreground mt-2">Connect your app to the Preto proxy in 3 steps to begin monitoring costs and discovering savings.</p>
                </div>

                <div className="text-left space-y-4">
                  <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/30">
                    <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center flex-shrink-0 text-sm font-bold">1</div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Change your base URL</p>
                      <p className="text-sm text-muted-foreground mt-1">Point your OpenAI/Anthropic SDK to the Preto proxy:</p>
                      <code className="block mt-2 text-xs bg-background p-2 rounded border border-border font-mono break-all">
                        https://proxy.preto.ai/v1
                      </code>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/30">
                    <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center flex-shrink-0 text-sm font-bold">2</div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Add your Preto API key</p>
                      <p className="text-sm text-muted-foreground mt-1">Include the X-Preto-Key header in your requests:</p>
                      <code className="block mt-2 text-xs bg-background p-2 rounded border border-border font-mono break-all">
                        X-Preto-Key: your-api-key-here
                      </code>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/30">
                    <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center flex-shrink-0 text-sm font-bold">3</div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Send a test request</p>
                      <p className="text-sm text-muted-foreground mt-1">Make any API call through the proxy. Your dashboard will light up within seconds.</p>
                    </div>
                  </div>
                </div>

                <Button variant="outline" onClick={() => navigate('/integration-guide')}>
                  View Full Integration Guide
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* No data for period — user has historical data but nothing in selected range */}
        {kpiData && !loading && !error && kpiData.all_time_requests > 0 && kpiData.total_requests === 0 && (
          <Card className="border-border">
            <CardContent className="pt-8 pb-8">
              <div className="max-w-sm mx-auto text-center space-y-3">
                <p className="text-lg font-semibold text-foreground">No data for this period</p>
                <p className="text-sm text-muted-foreground">There are no requests in the selected date range. Try a wider range.</p>
                <Button variant="outline" size="sm" onClick={() => handleDateRangeChange('30d')}>
                  View last 30 days
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Progressive onboarding — show checklist when data is sparse */}
        {kpiData && !loading && !error && kpiData.total_requests > 0 && kpiData.total_requests < 50 && (
          <Card className="border-brand-primary/30 bg-brand-primary/5">
            <CardContent className="pt-4 pb-4">
              <p className="text-sm font-semibold text-foreground mb-3">Getting started checklist</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { label: 'Send requests', done: kpiData.total_requests > 0, href: '/integration-guide' },
                  { label: 'Tag features', done: featureBreakdown.length > 0, href: '/integration-guide' },
                  { label: 'Configure pricing', done: kpiData.total_spend > 0 || kpiData.avg_cost_per_request > 0, href: '/settings/general' },
                  { label: 'Review recommendations', done: recommendations.some(r => r.status === 'implemented'), href: '/recommendations' },
                ].map((step) => (
                  <button
                    key={step.label}
                    onClick={() => !step.done && navigate(step.href)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                      step.done
                        ? 'text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30'
                        : 'text-muted-foreground hover:bg-accent cursor-pointer'
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/40 flex-shrink-0" />
                    )}
                    <span className={step.done ? 'line-through' : ''}>{step.label}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dashboard body — only show when there are requests */}
        {kpiData && !loading && !error && kpiData.total_requests > 0 && <KPICards data={kpiData} recommendationCount={recommendations.length} />}

        {/* Budget Progress Card — shown when cap is set, regardless of request count */}
        {budgetStatus && budgetStatus.enforcement_mode !== 'none' && budgetStatus.monthly_spend_cap && (() => {
          const pct = Math.min(budgetStatus.current_month_spend_usd / budgetStatus.monthly_spend_cap, 1.1);
          const pctDisplay = Math.round(Math.min(pct, 1) * 100);
          const isHard = budgetStatus.enforcement_mode === 'hard';
          const barColor = pct >= 1 ? 'bg-red-500' : pct >= 0.9 ? 'bg-yellow-500' : 'bg-blue-500';
          const now = new Date();
          const resetDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
          const resetStr = resetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          return (
            <Card className="border-border">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-muted rounded-lg">
                    <Gauge className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">
                        {formatCurrency(budgetStatus.current_month_spend_usd)} / {formatCurrency(budgetStatus.monthly_spend_cap)} budget used
                      </span>
                      <span className="text-sm font-semibold text-muted-foreground">{pctDisplay}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all ${barColor}`} style={{ width: `${pctDisplay}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {isHard ? 'Hard cap' : 'Soft cap'} · resets {resetStr}
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" className="shrink-0 text-xs" onClick={() => navigate('/settings/budget')}>
                    Manage
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* Skeleton loading for charts */}
        {chartsLoading && kpiData && kpiData.total_requests > 0 && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartCardSkeleton />
              <ChartCardSkeleton />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <RecommendationsSkeleton />
              <ActivityFeedSkeleton />
            </div>
          </>
        )}

        {/* All charts & widgets hidden when zero requests */}
        {!chartsLoading && (!kpiData || kpiData.total_requests > 0) && (() => {
          const hasPricingData = kpiData ? (kpiData.total_spend > 0 || kpiData.avg_cost_per_request > 0) : true;
          return <>

        {/* Spend Over Time - Only show when pricing data is available */}
        {hasPricingData && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle>Spend Over Time</CardTitle>
            <CardDescription>
              Daily cost breakdown by model
              {startDate && endDate && (
                <span className="text-muted-foreground/70"> · {new Date(startDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(endDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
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
                  <AreaChart data={chartData}>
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
                    {Object.keys(dailySpend[0] || {}).filter(k => k !== 'date' && k !== 'forecast').map((model, idx) => (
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
                    {forecast && (
                      <Area
                        type="monotone"
                        dataKey="forecast"
                        stroke="#6366f1"
                        strokeDasharray="5 5"
                        fill="none"
                        dot={false}
                        name="Forecast"
                        connectNulls
                      />
                    )}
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
        )}

        {/* Charts Row - Cost by Model and Cost by Feature */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost/Requests by Model */}
          <Card className="border-border">
            <CardHeader>
              {(() => {
                const allCostsZero = modelBreakdown.every(m => m.cost === 0);
                return (
                  <>
                    <CardTitle>{allCostsZero ? 'Requests by Model' : 'Cost by Model'}</CardTitle>
                    <CardDescription>
                      {allCostsZero ? 'Request distribution across AI models' : 'Spend distribution across AI models'}
                      {startDate && endDate && (
                        <span className="text-muted-foreground/70"> · {new Date(startDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(endDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      )}
                    </CardDescription>
                  </>
                );
              })()}
            </CardHeader>
            <CardContent>
              {modelBreakdown.length > 0 ? (() => {
                const allCostsZero = modelBreakdown.every(m => m.cost === 0);
                const barDataKey = allCostsZero ? 'requests' : 'cost';
                const totalRequests = modelBreakdown.reduce((s, m) => s + m.requests, 0);
                const totalCost = modelBreakdown.reduce((s, m) => s + m.cost, 0);
                return (
                  <div>
                    <ChartContainer
                      config={{
                        [barDataKey]: {
                          label: allCostsZero ? 'Requests' : 'Cost',
                          color: CHART_COLORS[0],
                        },
                      }}
                      className="h-[260px]"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={modelBreakdown} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
                          <XAxis type="number" tickFormatter={allCostsZero ? (v) => v.toLocaleString() : (v) => `$${v.toFixed(2)}`} stroke="hsl(var(--gray-400))" fontSize={12} />
                          <YAxis type="category" dataKey="name" stroke="hsl(var(--gray-400))" fontSize={12} width={160} tickFormatter={(v) => v.length > 18 ? v.slice(0, 18) + '…' : v} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar
                            dataKey={barDataKey}
                            radius={[0, 4, 4, 0]}
                            maxBarSize={32}
                            onClick={(data) => handleModelClick(data.name)}
                            className="cursor-pointer"
                          >
                            {modelBreakdown.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={getProviderColor(entry.provider, index)} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                    {/* Legend table */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 px-1">
                      {modelBreakdown.map((entry, index) => {
                        const pct = allCostsZero
                          ? (totalRequests > 0 ? ((entry.requests / totalRequests) * 100).toFixed(1) : '0')
                          : (totalCost > 0 ? ((entry.cost / totalCost) * 100).toFixed(1) : '0');
                        return (
                          <button
                            key={entry.name}
                            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                            onClick={() => handleModelClick(entry.name)}
                          >
                            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: getProviderColor(entry.provider, index) }} />
                            <span className="truncate max-w-[140px]" title={entry.name}>{entry.name}</span>
                            <span className="text-muted-foreground/60 tabular-nums">{pct}%</span>
                          </button>
                        );
                      })}
                    </div>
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
              <CardTitle>{hasPricingData ? 'Cost by Feature' : 'Requests by Feature'}</CardTitle>
              <CardDescription>
                {hasPricingData ? 'Spend breakdown by feature tag' : 'Request distribution by feature tag'}
                {startDate && endDate && (
                  <span className="text-muted-foreground/70"> · {new Date(startDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(endDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {featureBreakdown.length > 0 ? (() => {
                const allFeatureCostsZero = featureBreakdown.every(f => f.cost === 0);
                const barDataKey = allFeatureCostsZero ? 'requests' : 'cost';
                return (
                  <div>
                    <ChartContainer
                      config={{
                        [barDataKey]: {
                          label: allFeatureCostsZero ? 'Requests' : 'Cost',
                          color: 'hsl(var(--chart-2))',
                        },
                      }}
                      className="h-[300px]"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={featureBreakdown} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
                          <XAxis type="number" tickFormatter={allFeatureCostsZero ? (value) => `${value.toLocaleString()}` : (value) => `$${value.toFixed(2)}`} stroke="hsl(var(--gray-400))" fontSize={12} />
                          <YAxis type="category" dataKey="name" stroke="hsl(var(--gray-400))" fontSize={12} width={160} tickFormatter={(value) => value.length > 20 ? value.slice(0, 20) + '…' : value} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar
                            dataKey={barDataKey}
                            fill="hsl(var(--chart-2))"
                            radius={[0, 4, 4, 0]}
                            maxBarSize={40}
                            onClick={(data) => handleFeatureClick(data.name)}
                            className="cursor-pointer"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                    {allFeatureCostsZero && (
                      <p className="text-xs text-muted-foreground mt-1">Showing request distribution (cost data unavailable)</p>
                    )}
                  </div>
                );
              })() : (
                <div className="h-[300px] flex flex-col items-center justify-center text-center px-4">
                  <Tag className="w-12 h-12 text-muted-foreground/40 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Tag your requests to see {hasPricingData ? 'cost' : 'usage'} by feature</h3>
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
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Top Recommendations</CardTitle>
                  <CardDescription>High-impact cost optimization opportunities</CardDescription>
                </div>
                {recommendations.length > 0 && (() => {
                  const totalAvailableSavings = [...recommendations].sort((a, b) => b.monthly_savings - a.monthly_savings).slice(0, 3).reduce((sum, r) => sum + r.monthly_savings, 0);
                  return totalAvailableSavings > 0 ? (
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400 text-sm px-3 py-1">
                      {formatCurrency(totalAvailableSavings)}/mo available
                    </Badge>
                  ) : null;
                })()}
              </div>
            </CardHeader>
            <CardContent>
              {recommendations.length > 0 ? (() => {
                const sorted = [...recommendations].sort((a, b) => b.monthly_savings - a.monthly_savings).slice(0, 5);
                const allLackCost = sorted.every(r => r.monthly_savings === 0);

                // Group similar recommendations by type
                const grouped: { key: string; items: typeof sorted; representative: typeof sorted[0] }[] = [];
                const seen = new Set<string>();
                for (const rec of sorted) {
                  const groupKey = rec.type || rec.id;
                  if (seen.has(groupKey)) {
                    const existing = grouped.find(g => g.key === groupKey);
                    if (existing) existing.items.push(rec);
                  } else {
                    seen.add(groupKey);
                    grouped.push({ key: groupKey, items: [rec], representative: rec });
                  }
                }
                const displayGroups = grouped.slice(0, 3);

                return (
                  <div className="space-y-3">
                    {displayGroups.map(({ representative: rec, items }) => {
                      const severityBorder = rec.severity === 'high' ? 'border-l-red-500' : rec.severity === 'medium' ? 'border-l-yellow-500' : 'border-l-blue-400';
                      const SeverityIcon = rec.severity === 'high' ? AlertTriangle : rec.severity === 'medium' ? AlertTriangle : Lightbulb;
                      const totalSavings = items.reduce((s, r) => s + r.monthly_savings, 0);
                      const totalAffected = items.reduce((s, r) => s + (r.affected_requests || 0), 0);

                      return (
                        <div
                          key={rec.id}
                          className={`p-4 rounded-lg border border-border border-l-4 ${severityBorder} hover:border-brand-primary transition-colors cursor-pointer`}
                          onClick={() => handleRecommendationClick(rec.id)}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <SeverityIcon className={`w-3.5 h-3.5 flex-shrink-0 ${rec.severity === 'high' ? 'text-red-500' : rec.severity === 'medium' ? 'text-yellow-500' : 'text-blue-400'}`} />
                                <Badge
                                  variant={rec.severity === 'high' ? 'destructive' : rec.severity === 'medium' ? 'default' : 'secondary'}
                                  className={`text-[10px] px-1.5 py-0 ${
                                    rec.severity === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' :
                                    rec.severity === 'medium' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400' :
                                    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400'
                                  }`}
                                >
                                  {rec.severity}
                                </Badge>
                                {items.length > 1 && (
                                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                    {items.length} similar
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm font-semibold text-foreground">{rec.title}</p>
                              {items.length === 1 && (
                                <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{rec.description}</p>
                              )}
                              {items.length > 1 && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Affects: {items.map(i => i.title.split(' on ')[1] || i.title).slice(0, 3).join(', ')}
                                </p>
                              )}
                            </div>
                            <div className="text-right flex-shrink-0">
                              {totalSavings > 0 ? (
                                <Badge className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400">
                                  {formatCurrency(totalSavings)}/mo
                                </Badge>
                              ) : allLackCost && totalAffected > 0 ? (
                                <Badge variant="secondary" className="text-xs">
                                  {totalAffected.toLocaleString()} reqs
                                </Badge>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <Button variant="outline" className="w-full" asChild>
                      <a href="/recommendations">View All Recommendations</a>
                    </Button>
                  </div>
                );
              })() : (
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
              {recentRequests.length > 0 ? (() => {
                // Group identical requests by model + feature + time proximity (within 5s)
                const groups: { key: string; items: typeof recentRequests; representative: any }[] = [];
                for (const req of recentRequests) {
                  const ts = new Date(req.timestamp).getTime();
                  const existing = groups.find(g => {
                    const gTs = new Date(g.representative.timestamp).getTime();
                    return g.representative.model === req.model
                      && (g.representative.feature || '') === (req.feature || '')
                      && Math.abs(gTs - ts) < 5000;
                  });
                  if (existing) {
                    existing.items.push(req);
                  } else {
                    groups.push({ key: req.id, items: [req], representative: req });
                  }
                }

                return (
                  <div className="space-y-3">
                    {groups.map(({ representative: req, items }) => {
                      const totalTokens = items.reduce((s, r) => s + (r.input_tokens || 0) + (r.output_tokens || 0), 0);
                      const totalCost = items.reduce((s, r) => s + (r.cost || 0), 0);
                      const statusCode = req.status_code || req.response_status || 200;
                      const isSuccess = statusCode >= 200 && statusCode < 300;
                      const isRetry = statusCode === 429;
                      const isError = statusCode >= 400 && !isRetry;
                      const statusColor = isError ? 'bg-red-500' : isRetry ? 'bg-yellow-500' : 'bg-green-500';

                      return (
                        <div
                          key={req.id}
                          className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-brand-primary transition-colors cursor-pointer"
                          onClick={() => handleRequestClick(req.id)}
                        >
                          <div className="flex items-center space-x-3">
                            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${statusColor}`} title={isError ? 'Failed' : isRetry ? 'Rate limited' : 'Success'} />
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {req.model}
                                {items.length > 1 && (
                                  <span className="text-muted-foreground font-normal ml-1.5">× {items.length}</span>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(req.timestamp).toLocaleTimeString()} · {totalTokens.toLocaleString()} tokens
                              </p>
                            </div>
                          </div>
                          <div className="text-right flex items-center gap-2">
                            <div>
                              <p className={`text-sm font-semibold tabular-nums ${totalCost > 0 ? 'text-foreground' : 'text-muted-foreground'}`}>
                                {totalCost > 0 ? formatCurrency(totalCost) : '$0.00'}
                              </p>
                              {req.feature && (
                                <Badge variant="secondary" className="text-xs mt-1">
                                  {req.feature}
                                </Badge>
                              )}
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40" />
                          </div>
                        </div>
                      );
                    })}
                    <Button variant="outline" className="w-full" asChild>
                      <a href="/logs">View All Logs</a>
                    </Button>
                  </div>
                );
              })() : (
                <div className="py-8 text-center text-muted-foreground">
                  No requests yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Top Cost Drivers — only show when pricing data exists (otherwise duplicates Cost by Model with $0) */}
        {modelBreakdown.length > 0 && hasPricingData && (
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Top Cost Drivers</CardTitle>
              <CardDescription>Models consuming the most budget</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Donut Chart */}
                <ChartContainer
                  config={{ cost: { label: 'Cost', color: 'hsl(var(--chart-1))' } }}
                  className="h-[200px] w-full"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={modelBreakdown.slice(0, 5)}
                        dataKey="cost"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        onClick={(data) => handleModelClick(data.name)}
                      >
                        {modelBreakdown.slice(0, 5).map((entry, index) => (
                          <Cell key={`driver-${index}`} fill={getProviderColor(entry.provider, index)} className="cursor-pointer hover:opacity-80" />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </ChartContainer>
                {/* Ranked list */}
                <div className="space-y-3">
                  {modelBreakdown.slice(0, 5).map((model, index) => {
                    const totalCost = modelBreakdown.reduce((s, m) => s + m.cost, 0);
                    const pct = totalCost > 0 ? ((model.cost / totalCost) * 100).toFixed(1) : '0.0';
                    return (
                      <div
                        key={model.name}
                        className="flex items-center justify-between cursor-pointer hover:bg-accent/50 p-2 rounded-md transition-colors"
                        onClick={() => handleModelClick(model.name)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getProviderColor(model.provider, index) }} />
                          <div>
                            <span className="text-sm font-medium text-foreground">{model.name}</span>
                            {model.long_context_request_count > 0 && (
                              <p className="text-xs text-purple-600 mt-0.5">
                                {model.long_context_request_count.toLocaleString()} long-context requests (inputs &gt; 200K tokens, 2× rate)
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-semibold text-foreground tabular-nums">{formatCurrency(model.cost)}</span>
                          <span className="text-xs text-muted-foreground ml-2">{pct}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        </>;
        })()}
      </div>
    </AppLayout>
  );
}
