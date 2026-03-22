import { useState, useEffect, useRef } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, ArrowRight, TrendingDown, Layers, GitCompare, RefreshCw, Clock, BarChart3, AlertCircle } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { getProviderComparison, getWhatIfAnalysis } from '@/services/api';

const TIMEOUT_MS = 15000;

interface Alternative {
  provider: string;
  model: string;
  hypothetical_cost_cents: number;
  savings_cents: number;
  savings_percentage: number;
}

interface ModelComparison {
  current_model: string;
  current_provider: string;
  request_count: number;
  current_cost_cents: number;
  alternatives: Alternative[];
}

interface ComparisonData {
  models: ModelComparison[];
  total_current_cost_cents: number;
  total_best_alternative_cents: number;
  potential_savings_cents: number;
  potential_savings_percentage: number;
}

interface WhatIfData {
  target_provider: string;
  current_total_cents: number;
  hypothetical_total_cents: number;
  savings_cents: number;
  savings_percentage: number;
  model_mapping: Array<{
    from_model: string;
    to_model: string | null;
    current_cost_cents: number;
    hypothetical_cost_cents: number;
    note?: string;
  }>;
}

const PROVIDERS = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'google', label: 'Google' },
  { value: 'cohere', label: 'Cohere' },
  { value: 'togetherai', label: 'Together AI' },
];

function fetchWithTimeout<T>(promise: Promise<T>, ms: number, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('aborted')); });
    promise.then(
      (val) => { clearTimeout(timer); resolve(val); },
      (err) => { clearTimeout(timer); reject(err); },
    );
  });
}

function NoPricingDataCard({ modelCount, requestCount }: { modelCount: number; requestCount: number }) {
  return (
    <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
      <CardContent className="pt-6 pb-6">
        <div className="max-w-lg mx-auto text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center mx-auto">
            <GitCompare className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Pricing Data Not Available Yet</h3>
            <p className="text-sm text-muted-foreground">
              We've detected {requestCount.toLocaleString()} requests across {modelCount} model{modelCount !== 1 ? 's' : ''}, but
              pricing data hasn't been calculated yet. Cost comparisons require pricing information to find cheaper alternatives.
            </p>
          </div>

          <div className="text-left bg-background rounded-lg p-4 border border-border">
            <p className="text-sm font-medium text-foreground mb-3">What you'll see when pricing is available:</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-blue-500 flex-shrink-0" />
                Current cost per model and total monthly spend
              </li>
              <li className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-blue-500 flex-shrink-0" />
                Cheaper alternatives from other providers
              </li>
              <li className="flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-500 flex-shrink-0" />
                What-if analysis for provider switching scenarios
              </li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Comparison() {
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [whatIf, setWhatIf] = useState<WhatIfData | null>(null);
  const [targetProvider, setTargetProvider] = useState<string>('anthropic');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isTimeout, setIsTimeout] = useState(false);
  const [hasNoData, setHasNoData] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const fetchComparison = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setIsTimeout(false);
    setHasNoData(false);

    try {
      const data = await fetchWithTimeout(
        getProviderComparison(),
        TIMEOUT_MS,
        controller.signal,
      );
      if (!data || (data.models && data.models.length === 0)) {
        setHasNoData(true);
      } else {
        setComparison(data);
      }
    } catch (err: any) {
      if (err.message === 'aborted') return;
      if (err.message === 'timeout') {
        setIsTimeout(true);
      } else {
        setError(err?.response?.data?.detail || err?.message || 'Failed to load comparison data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComparison();
    return () => { abortRef.current?.abort(); };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchWhatIf = async () => {
      try {
        const data = await fetchWithTimeout(
          getWhatIfAnalysis(targetProvider),
          TIMEOUT_MS,
          controller.signal,
        );
        setWhatIf(data);
      } catch (err: any) {
        if (err.message !== 'aborted') {
          console.error('Failed to fetch what-if analysis:', err);
        }
      }
    };
    fetchWhatIf();
    return () => controller.abort();
  }, [targetProvider]);

  const whatIfChartData = whatIf?.model_mapping.map((m) => ({
    model: m.from_model.length > 20 ? m.from_model.slice(0, 18) + '...' : m.from_model,
    current: m.current_cost_cents / 100,
    alternative: m.hypothetical_cost_cents / 100,
  })) || [];

  const chartConfig = {
    current: { label: 'Current', color: 'hsl(var(--chart-1))' },
    alternative: { label: targetProvider, color: 'hsl(var(--chart-2))' },
  };

  const formatCents = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  // Detect "data exists but no pricing" — models present but all costs zero
  const hasModelsButNoPricing = comparison
    && comparison.models.length > 0
    && comparison.total_current_cost_cents === 0
    && comparison.models.every(m => m.current_cost_cents === 0);

  // Timeout state
  if (isTimeout && !loading) {
    return (
      <AppLayout>
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Cost Comparison</h1>
            <p className="text-muted-foreground mt-1">Compare your current costs across providers</p>
          </div>
          <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-4 max-w-md mx-auto">
                <div className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mx-auto">
                  <Clock className="w-7 h-7 text-amber-600 dark:text-amber-400" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">This is taking longer than expected</h3>
                <p className="text-sm text-muted-foreground">
                  The comparison analysis timed out. This can happen with large datasets. Try again or come back later.
                </p>
                <Button onClick={fetchComparison} variant="outline">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  // No data state
  if (hasNoData && !loading) {
    return (
      <AppLayout>
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Cost Comparison</h1>
            <p className="text-muted-foreground mt-1">Compare your current costs across providers</p>
          </div>
          <Card className="border-border">
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-4 max-w-md mx-auto">
                <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto">
                  <BarChart3 className="w-7 h-7 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">No comparison data yet</h3>
                <p className="text-sm text-muted-foreground">
                  Cost comparison analyzes your API usage to find cheaper alternatives across providers.
                  Start sending requests through the proxy to see comparisons.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  // No pricing data state (standalone)
  if (hasModelsButNoPricing && !loading) {
    return (
      <AppLayout>
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Cost Comparison</h1>
            <p className="text-muted-foreground mt-1">Compare your current costs across providers</p>
          </div>
          <NoPricingDataCard
            modelCount={comparison!.models.length}
            requestCount={comparison!.models.reduce((sum, m) => sum + m.request_count, 0)}
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Cost Comparison</h1>
          <p className="text-muted-foreground mt-1">
            Compare your current costs across providers and explore alternatives
          </p>
        </div>

        {error && (
          <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-amber-700 dark:text-amber-400">{error}</p>
                <Button variant="outline" size="sm" onClick={fetchComparison}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary Cards */}
        {comparison && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Current Monthly Cost</p>
                    <p className="text-2xl font-bold">
                      {formatCents(comparison.total_current_cost_cents)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                    <TrendingDown className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Best Alternative Cost</p>
                    <p className="text-2xl font-bold text-green-700">
                      {formatCents(comparison.total_best_alternative_cents)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                    <Layers className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Potential Savings</p>
                    <p className="text-2xl font-bold text-amber-700">
                      {formatCents(comparison.potential_savings_cents)}
                      <span className="text-sm font-normal ml-1">
                        ({comparison.potential_savings_percentage}%)
                      </span>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Model-by-Model Comparison Table */}
        {comparison && comparison.models.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitCompare className="w-5 h-5" />
                Model Comparison
              </CardTitle>
              <CardDescription>
                Cost comparison for each model you use with equivalent alternatives
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {comparison.models.map((model, i) => (
                  <div key={i} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{model.current_model}</span>
                          <Badge variant="outline">{model.current_provider}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {model.request_count.toLocaleString()} requests | {formatCents(model.current_cost_cents)}
                        </p>
                      </div>
                    </div>

                    {model.alternatives.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {model.alternatives.map((alt, j) => (
                          <div
                            key={j}
                            className={`flex items-center justify-between p-3 rounded-md border ${
                              alt.savings_cents > 0 ? 'bg-green-50 border-green-200' : 'bg-gray-50'
                            }`}
                          >
                            <div>
                              <p className="text-sm font-medium">{alt.model}</p>
                              <Badge variant="secondary" className="text-xs mt-1">{alt.provider}</Badge>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold">{formatCents(alt.hypothetical_cost_cents)}</p>
                              {alt.savings_cents > 0 && (
                                <p className="text-xs text-green-600 font-medium">
                                  Save {alt.savings_percentage}%
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No equivalent alternatives found</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* What-If Analysis */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRight className="w-5 h-5" />
                  What-If Analysis
                </CardTitle>
                <CardDescription>
                  See what your costs would be if you switched to a different provider
                </CardDescription>
              </div>
              <Select value={targetProvider} onValueChange={setTargetProvider}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROVIDERS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {whatIf && (
              <div className="space-y-4">
                <div className="flex items-center gap-6 p-4 rounded-lg bg-muted/50">
                  <div>
                    <p className="text-sm text-muted-foreground">Current</p>
                    <p className="text-xl font-bold">{formatCents(whatIf.current_total_cents)}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">With {PROVIDERS.find(p => p.value === targetProvider)?.label}</p>
                    <p className="text-xl font-bold">{formatCents(whatIf.hypothetical_total_cents)}</p>
                  </div>
                  <div className="ml-auto">
                    <Badge variant={whatIf.savings_cents > 0 ? 'default' : 'secondary'} className="text-sm">
                      {whatIf.savings_cents > 0 ? `Save ${whatIf.savings_percentage}%` : 'No savings'}
                    </Badge>
                  </div>
                </div>

                {whatIfChartData.length > 0 && (
                  <ChartContainer config={chartConfig} className="h-64 w-full">
                    <BarChart data={whatIfChartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                      <XAxis dataKey="model" fontSize={12} />
                      <YAxis tickFormatter={(val) => `$${val}`} fontSize={12} />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(value, name) => [`$${Number(value).toFixed(2)}`, name === 'current' ? 'Current' : PROVIDERS.find(p => p.value === targetProvider)?.label || targetProvider]}
                          />
                        }
                      />
                      <Bar dataKey="current" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="alternative" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                )}

                {/* Model Mapping Table */}
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-3 font-medium">Current Model</th>
                        <th className="text-left p-3 font-medium">Alternative</th>
                        <th className="text-right p-3 font-medium">Current Cost</th>
                        <th className="text-right p-3 font-medium">New Cost</th>
                        <th className="text-right p-3 font-medium">Savings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {whatIf.model_mapping.map((m, i) => {
                        const savings = m.current_cost_cents - m.hypothetical_cost_cents;
                        return (
                          <tr key={i} className="border-t">
                            <td className="p-3 font-medium">{m.from_model}</td>
                            <td className="p-3">
                              {m.to_model || <span className="text-muted-foreground italic">No equivalent</span>}
                            </td>
                            <td className="p-3 text-right">{formatCents(m.current_cost_cents)}</td>
                            <td className="p-3 text-right">{formatCents(m.hypothetical_cost_cents)}</td>
                            <td className={`p-3 text-right font-medium ${savings > 0 ? 'text-green-600' : savings < 0 ? 'text-red-600' : ''}`}>
                              {savings > 0 ? '+' : ''}{formatCents(Math.abs(savings))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {loading && (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                Loading comparison data...
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

// Exported content component for use in CostInsights tabbed page
export function ComparisonContent() {
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [whatIf, setWhatIf] = useState<WhatIfData | null>(null);
  const [targetProvider, setTargetProvider] = useState<string>('anthropic');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isTimeout, setIsTimeout] = useState(false);
  const [hasNoData, setHasNoData] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const fetchComparison = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setIsTimeout(false);
    setHasNoData(false);
    try {
      const data = await fetchWithTimeout(getProviderComparison(), TIMEOUT_MS, controller.signal);
      if (!data || (data.models && data.models.length === 0)) {
        setHasNoData(true);
      } else {
        setComparison(data);
      }
    } catch (err: any) {
      if (err.message === 'aborted') return;
      if (err.message === 'timeout') { setIsTimeout(true); }
      else { setError(err?.response?.data?.detail || err?.message || 'Failed to load comparison data'); }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchComparison(); return () => { abortRef.current?.abort(); }; }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetch = async () => {
      try {
        const data = await fetchWithTimeout(getWhatIfAnalysis(targetProvider), TIMEOUT_MS, controller.signal);
        setWhatIf(data);
      } catch (err: any) { if (err.message !== 'aborted') console.error(err); }
    };
    fetch();
    return () => controller.abort();
  }, [targetProvider]);

  const whatIfChartData = whatIf?.model_mapping.map((m) => ({
    model: m.from_model.length > 20 ? m.from_model.slice(0, 18) + '...' : m.from_model,
    current: m.current_cost_cents / 100,
    alternative: m.hypothetical_cost_cents / 100,
  })) || [];

  const chartConfig = {
    current: { label: 'Current', color: 'hsl(var(--chart-1))' },
    alternative: { label: targetProvider, color: 'hsl(var(--chart-2))' },
  };

  const formatCents = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  // Detect "data exists but no pricing"
  const hasModelsButNoPricingContent = comparison
    && comparison.models.length > 0
    && comparison.total_current_cost_cents === 0
    && comparison.models.every(m => m.current_cost_cents === 0);

  if (isTimeout && !loading) {
    return (
      <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
        <CardContent className="pt-6 pb-6">
          <div className="text-center space-y-4 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7 text-amber-600 dark:text-amber-400" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">This is taking longer than expected</h3>
            <p className="text-sm text-muted-foreground">The comparison analysis timed out. Try again.</p>
            <Button onClick={fetchComparison} variant="outline"><RefreshCw className="w-4 h-4 mr-2" />Retry</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (hasNoData && !loading) {
    return (
      <Card className="border-border">
        <CardContent className="pt-6 pb-6">
          <div className="text-center space-y-4 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto">
              <BarChart3 className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No comparison data yet</h3>
            <p className="text-sm text-muted-foreground">
              Cost comparison analyzes your API usage to find cheaper alternatives. Start sending requests through the proxy.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (hasModelsButNoPricingContent && !loading) {
    return (
      <NoPricingDataCard
        modelCount={comparison!.models.length}
        requestCount={comparison!.models.reduce((sum, m) => sum + m.request_count, 0)}
      />
    );
  }

  if (loading) {
    return <div className="h-64 flex items-center justify-center text-muted-foreground">Loading comparison data...</div>;
  }

  // Check if what-if data is meaningful (has any non-zero costs)
  const whatIfHasData = whatIf && (whatIf.current_total_cents > 0 || whatIf.hypothetical_total_cents > 0);

  return (
    <div className="space-y-6">
      {error && (
        <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-amber-700 dark:text-amber-400">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchComparison}><RefreshCw className="w-4 h-4 mr-2" />Retry</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {comparison && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Current Monthly Cost</p>
                    <p className="text-2xl font-bold tabular-nums">{formatCents(comparison.total_current_cost_cents)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <TrendingDown className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Best Alternative Cost</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400 tabular-nums">{formatCents(comparison.total_best_alternative_cents)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                    <Layers className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Potential Savings</p>
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                      {formatCents(comparison.potential_savings_cents)}
                      <span className="text-sm font-normal ml-1">({comparison.potential_savings_percentage}%)</span>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {comparison.models.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><GitCompare className="w-5 h-5" />Model Comparison</CardTitle>
                <CardDescription>Cost comparison for each model</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {comparison.models.map((model, i) => (
                    <div key={i} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{model.current_model}</span>
                            <Badge variant="outline">{model.current_provider}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {model.request_count.toLocaleString()} requests | {formatCents(model.current_cost_cents)}
                          </p>
                        </div>
                      </div>
                      {model.alternatives.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                          {model.alternatives.map((alt, j) => (
                            <div key={j} className={`flex items-center justify-between p-3 rounded-md border ${alt.savings_cents > 0 ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800' : 'bg-muted/50'}`}>
                              <div>
                                <p className="text-sm font-medium">{alt.model}</p>
                                <Badge variant="secondary" className="text-xs mt-1">{alt.provider}</Badge>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold tabular-nums">{formatCents(alt.hypothetical_cost_cents)}</p>
                                {alt.savings_cents > 0 && <p className="text-xs text-green-600 dark:text-green-400 font-medium">Save {alt.savings_percentage}%</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <AlertCircle className="w-4 h-4 flex-shrink-0" />
                          <span>
                            {model.current_cost_cents === 0
                              ? 'Pricing data not yet available for this model'
                              : `No equivalent alternatives found for ${model.current_provider} models`}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* What-If Analysis — only show when there's meaningful cost data */}
      {whatIfHasData && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2"><ArrowRight className="w-5 h-5" />What-If Analysis</CardTitle>
                <CardDescription>See costs if you switched providers</CardDescription>
              </div>
              <Select value={targetProvider} onValueChange={setTargetProvider}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>{PROVIDERS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-6 p-4 rounded-lg bg-muted/50">
                <div>
                  <p className="text-sm text-muted-foreground">Current</p>
                  <p className="text-xl font-bold tabular-nums">{formatCents(whatIf!.current_total_cents)}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">With {PROVIDERS.find(p => p.value === targetProvider)?.label}</p>
                  <p className="text-xl font-bold tabular-nums">{formatCents(whatIf!.hypothetical_total_cents)}</p>
                </div>
                <div className="ml-auto">
                  <Badge variant={whatIf!.savings_cents > 0 ? 'default' : 'secondary'} className="text-sm">
                    {whatIf!.savings_cents > 0 ? `Save ${whatIf!.savings_percentage}%` : 'No savings'}
                  </Badge>
                </div>
              </div>
              {whatIfChartData.length > 0 && (
                <ChartContainer config={chartConfig} className="h-64 w-full">
                  <BarChart data={whatIfChartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <XAxis dataKey="model" fontSize={12} />
                    <YAxis tickFormatter={(val) => `$${val}`} fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => [`$${Number(value).toFixed(2)}`, name === 'current' ? 'Current' : PROVIDERS.find(p => p.value === targetProvider)?.label || targetProvider]} />} />
                    <Bar dataKey="current" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="alternative" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* What-If loading state — only when main data has pricing */}
      {!whatIf && comparison && comparison.total_current_cost_cents > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ArrowRight className="w-5 h-5" />What-If Analysis</CardTitle>
            <CardDescription>See costs if you switched providers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-32 flex items-center justify-center text-muted-foreground">Loading what-if analysis...</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
