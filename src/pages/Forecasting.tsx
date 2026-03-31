import { useState, useEffect } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TrendingUp, TrendingDown, AlertTriangle, Calendar, DollarSign, BarChart3, Bell, Target, Info } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { getForecast, getForecastAnomalies, getBudgetProjection } from '@/services/api';

interface ForecastData {
  dates: string[];
  point: number[];
  lower: number[];
  upper: number[];
}

interface Anomaly {
  date: string;
  cost: number;
  expected: number;
  deviation: number;
  type: 'spike' | 'drop';
}

interface BudgetProjection {
  exhaustion_date: string | null;
  projected_monthly_spend: number | null;
  budget_usd: number | null;
  days_remaining: number | null;
}

const MIN_TRAINING_DAYS = 14;

export default function Forecasting() {
  const [horizon, setHorizon] = useState<string>('30');
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [trainingDays, setTrainingDays] = useState<number>(0);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [budgetProjection, setBudgetProjection] = useState<BudgetProjection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInsufficientData, setIsInsufficientData] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      setIsInsufficientData(false);
      try {
        const [forecastResult, anomalyResult, budgetResult] = await Promise.allSettled([
          getForecast(parseInt(horizon)),
          getForecastAnomalies(),
          getBudgetProjection(),
        ]);

        // Handle forecast result — this is the one that fails with insufficient data
        if (forecastResult.status === 'fulfilled') {
          setForecast(forecastResult.value.forecast);
          setTrainingDays(forecastResult.value.training_days);
        } else {
          const err = forecastResult.reason;
          const status = err?.response?.status || err?.statusCode;
          const detail = err?.response?.data?.detail || err?.message || '';
          const detailLower = detail.toLowerCase();
          if (
            status === 400 ||
            detailLower.includes('not enough') ||
            detailLower.includes('insufficient') ||
            detailLower.includes('need at least') ||
            detailLower.includes('days of data')
          ) {
            setIsInsufficientData(true);
            const gotMatch = detail.match(/got\s+(\d+)/i);
            if (gotMatch) {
              setTrainingDays(parseInt(gotMatch[1]));
            } else {
              const daysMatch = detail.match(/(\d+)/);
              if (daysMatch) setTrainingDays(parseInt(daysMatch[1]));
            }
          } else {
            setError(detail || 'Failed to load forecast data');
          }
        }

        // Handle anomalies and budget independently
        if (anomalyResult.status === 'fulfilled') {
          setAnomalies(anomalyResult.value.anomalies as Anomaly[]);
        }
        if (budgetResult.status === 'fulfilled') {
          setBudgetProjection(budgetResult.value);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [horizon]);

  // Build chart data from forecast
  const chartData = forecast
    ? forecast.dates.map((date, i) => ({
        date: date,
        point: forecast.point[i],
        lower: forecast.lower[i],
        upper: forecast.upper[i],
        range: [forecast.lower[i], forecast.upper[i]],
      }))
    : [];

  const chartConfig = {
    point: { label: 'Forecast', color: 'hsl(var(--chart-1))' },
    lower: { label: 'Lower Bound', color: 'hsl(var(--chart-2))' },
    upper: { label: 'Upper Bound', color: 'hsl(var(--chart-2))' },
  };

  const progressPercent = Math.min((trainingDays / MIN_TRAINING_DAYS) * 100, 100);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">Cost Forecasting</h1>
              <TooltipProvider>
                <UITooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs text-xs">
                    Forecasts use exponential smoothing on up to 90 days of historical data.
                    Accuracy may be lower with less than 30 days of history or highly irregular usage.
                    We recommend A/B testing before making provider or model switches.
                  </TooltipContent>
                </UITooltip>
              </TooltipProvider>
            </div>
            <p className="text-muted-foreground mt-1">
              {isInsufficientData
                ? 'Building your forecast model — more data needed'
                : `Predictive cost analysis based on ${trainingDays} days of historical data`}
            </p>
          </div>
          {!isInsufficientData && (
            <Select value={horizon} onValueChange={setHorizon}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="14">14 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="60">60 days</SelectItem>
                <SelectItem value="90">90 days</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Generic error */}
        {error && !isInsufficientData && (
          <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-5 h-5" />
                <p className="text-sm">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Insufficient Data State */}
        {isInsufficientData && !loading && (
          <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
            <CardContent className="pt-6 pb-6">
              <div className="max-w-lg mx-auto text-center space-y-6">
                <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center mx-auto">
                  <BarChart3 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">Building Your Forecast</h3>
                  <p className="text-sm text-muted-foreground">
                    We need at least {MIN_TRAINING_DAYS} days of usage data to generate accurate predictions.
                  </p>
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Data collected</span>
                    <span className="font-medium text-foreground">{trainingDays} / {MIN_TRAINING_DAYS} days</span>
                  </div>
                  <Progress value={progressPercent} className="h-3" />
                  <p className="text-xs text-muted-foreground">
                    {trainingDays === 0
                      ? 'Start sending requests through the proxy to begin collecting data.'
                      : `${MIN_TRAINING_DAYS - trainingDays} more days of data needed.`}
                  </p>
                </div>

                {/* What you'll see preview */}
                <div className="text-left bg-background rounded-lg p-4 border border-border">
                  <p className="text-sm font-medium text-foreground mb-3">What you'll see when ready:</p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      Predicted daily costs with confidence intervals
                    </li>
                    <li className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      Budget exhaustion projections
                    </li>
                    <li className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      Cost anomaly detection
                    </li>
                    <li className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      Best-case and worst-case scenarios
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Budget Exhaustion Warning */}
        {budgetProjection?.exhaustion_date && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-red-800">Budget Exhaustion Warning</p>
                    <p className="text-sm text-red-600">
                      At current spending rates, your ${budgetProjection.budget_usd?.toFixed(2)} monthly budget
                      will be exhausted by <strong>{budgetProjection.exhaustion_date}</strong>
                      {budgetProjection.days_remaining && ` (${budgetProjection.days_remaining} days)`}.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-red-600">Projected monthly spend</p>
                  <p className="text-2xl font-bold text-red-800">
                    ${budgetProjection.projected_monthly_spend?.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Forecast Chart — only show when we have data */}
        {!isInsufficientData && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Cost Forecast ({horizon}-day horizon)
              </CardTitle>
              <CardDescription>
                Predicted daily cost with 95% confidence interval
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-80 flex items-center justify-center text-muted-foreground">
                  Loading forecast...
                </div>
              ) : chartData.length > 0 ? (
                <ChartContainer config={chartConfig} className="h-80 w-full">
                  <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="ciGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tickFormatter={(val) => {
                        const d = new Date(val);
                        return `${d.getMonth() + 1}/${d.getDate()}`;
                      }}
                      fontSize={12}
                    />
                    <YAxis
                      tickFormatter={(val) => `$${val}`}
                      fontSize={12}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value, name) => {
                            const label = name === 'point' ? 'Forecast' : name === 'lower' ? 'Lower' : 'Upper';
                            return [`$${Number(value).toFixed(2)}`, label];
                          }}
                        />
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="upper"
                      stroke="none"
                      fill="url(#ciGradient)"
                      fillOpacity={1}
                    />
                    <Area
                      type="monotone"
                      dataKey="lower"
                      stroke="none"
                      fill="white"
                      fillOpacity={1}
                    />
                    <Area
                      type="monotone"
                      dataKey="point"
                      stroke="hsl(var(--chart-1))"
                      strokeWidth={2}
                      fill="url(#forecastGradient)"
                      fillOpacity={1}
                    />
                  </AreaChart>
                </ChartContainer>
              ) : (
                <div className="h-80 flex items-center justify-center text-muted-foreground">
                  Not enough data to generate forecast. At least 14 days of usage required.
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Summary Cards */}
        {forecast && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Projected Total ({horizon}d)</p>
                    <p className="text-2xl font-bold">
                      ${forecast.point.reduce((a, b) => a + b, 0).toFixed(2)}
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
                    <p className="text-sm text-muted-foreground">Best Case ({horizon}d)</p>
                    <p className="text-2xl font-bold text-green-700">
                      ${forecast.lower.reduce((a, b) => a + b, 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Worst Case ({horizon}d)</p>
                    <p className="text-2xl font-bold text-red-700">
                      ${forecast.upper.reduce((a, b) => a + b, 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Anomaly Timeline */}
        {anomalies.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Cost Anomalies
              </CardTitle>
              <CardDescription>
                Unusual cost patterns detected in the last 90 days
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {anomalies.map((anomaly, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant={anomaly.type === 'spike' ? 'destructive' : 'default'}>
                        {anomaly.type === 'spike' ? 'Spike' : 'Drop'}
                      </Badge>
                      <div>
                        <p className="font-medium">{anomaly.date}</p>
                        <p className="text-sm text-muted-foreground">
                          Expected: ${anomaly.expected.toFixed(2)} | Deviation: {anomaly.deviation.toFixed(1)} sigma
                        </p>
                      </div>
                    </div>
                    <p className="text-lg font-semibold">
                      ${anomaly.cost.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}

// Exported content component for use in CostInsights tabbed page
export function ForecastingContent() {
  const [horizon, setHorizon] = useState<string>('30');
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [trainingDays, setTrainingDays] = useState<number>(0);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [budgetProjection, setBudgetProjection] = useState<BudgetProjection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInsufficientData, setIsInsufficientData] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      setIsInsufficientData(false);
      try {
        const [forecastResult, anomalyResult, budgetResult] = await Promise.allSettled([
          getForecast(parseInt(horizon)),
          getForecastAnomalies(),
          getBudgetProjection(),
        ]);

        // Handle forecast result — this is the one that fails with insufficient data
        if (forecastResult.status === 'fulfilled') {
          setForecast(forecastResult.value.forecast);
          setTrainingDays(forecastResult.value.training_days);
        } else {
          const err = forecastResult.reason;
          const status = err?.response?.status || err?.statusCode;
          const detail = err?.response?.data?.detail || err?.message || '';
          const detailLower = detail.toLowerCase();
          if (
            status === 400 ||
            detailLower.includes('not enough') ||
            detailLower.includes('insufficient') ||
            detailLower.includes('need at least') ||
            detailLower.includes('days of data')
          ) {
            setIsInsufficientData(true);
            const gotMatch = detail.match(/got\s+(\d+)/i);
            if (gotMatch) {
              setTrainingDays(parseInt(gotMatch[1]));
            } else {
              const daysMatch = detail.match(/(\d+)/);
              if (daysMatch) setTrainingDays(parseInt(daysMatch[1]));
            }
          } else {
            setError(detail || 'Failed to load forecast data');
          }
        }

        // Handle anomalies and budget independently
        if (anomalyResult.status === 'fulfilled') {
          setAnomalies(anomalyResult.value.anomalies as Anomaly[]);
        }
        if (budgetResult.status === 'fulfilled') {
          setBudgetProjection(budgetResult.value);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [horizon]);

  const chartData = forecast
    ? forecast.dates.map((date, i) => ({
        date,
        point: forecast.point[i],
        lower: forecast.lower[i],
        upper: forecast.upper[i],
      }))
    : [];

  const chartConfig = {
    point: { label: 'Forecast', color: 'hsl(var(--chart-1))' },
    lower: { label: 'Lower Bound', color: 'hsl(var(--chart-2))' },
    upper: { label: 'Upper Bound', color: 'hsl(var(--chart-2))' },
  };

  const progressPercent = Math.min((trainingDays / MIN_TRAINING_DAYS) * 100, 100);

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">
          {isInsufficientData
            ? 'Building your forecast model — more data needed'
            : `Predictive cost analysis based on ${trainingDays} days of historical data`}
        </p>
        {!isInsufficientData && (
          <Select value={horizon} onValueChange={setHorizon}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 days</SelectItem>
              <SelectItem value="14">14 days</SelectItem>
              <SelectItem value="30">30 days</SelectItem>
              <SelectItem value="60">60 days</SelectItem>
              <SelectItem value="90">90 days</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      {error && !isInsufficientData && (
        <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5" />
              <p className="text-sm">{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {isInsufficientData && !loading && (
        <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
          <CardContent className="pt-6 pb-6">
            <div className="max-w-lg mx-auto text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center mx-auto">
                <BarChart3 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Building Your Forecast</h3>
                <p className="text-sm text-muted-foreground">
                  We need at least {MIN_TRAINING_DAYS} days of usage data to generate accurate predictions.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Data collected</span>
                  <span className="font-medium text-foreground">{trainingDays} / {MIN_TRAINING_DAYS} days</span>
                </div>
                <Progress value={progressPercent} className="h-3" />
              </div>
              <div className="text-left bg-background rounded-lg p-4 border border-border">
                <p className="text-sm font-medium text-foreground mb-3">What you'll see when ready:</p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    Predicted daily costs with confidence intervals
                  </li>
                  <li className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    Budget exhaustion projections
                  </li>
                  <li className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    Cost anomaly detection
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {budgetProjection?.exhaustion_date && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="font-semibold text-red-800">Budget Exhaustion Warning</p>
                  <p className="text-sm text-red-600">
                    At current spending rates, your ${budgetProjection.budget_usd?.toFixed(2)} monthly budget
                    will be exhausted by <strong>{budgetProjection.exhaustion_date}</strong>
                    {budgetProjection.days_remaining && ` (${budgetProjection.days_remaining} days)`}.
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-red-600">Projected monthly spend</p>
                <p className="text-2xl font-bold text-red-800">
                  ${budgetProjection.projected_monthly_spend?.toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!isInsufficientData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Cost Forecast ({horizon}-day horizon)
            </CardTitle>
            <CardDescription>Predicted daily cost with 95% confidence interval</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-80 flex items-center justify-center text-muted-foreground">Loading forecast...</div>
            ) : chartData.length > 0 ? (
              <ChartContainer config={chartConfig} className="h-80 w-full">
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="forecastGradientInner" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ciGradientInner" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tickFormatter={(val) => { const d = new Date(val); return `${d.getMonth() + 1}/${d.getDate()}`; }} fontSize={12} />
                  <YAxis tickFormatter={(val) => `$${val}`} fontSize={12} />
                  <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => { const label = name === 'point' ? 'Forecast' : name === 'lower' ? 'Lower' : 'Upper'; return [`$${Number(value).toFixed(2)}`, label]; }} />} />
                  <Area type="monotone" dataKey="upper" stroke="none" fill="url(#ciGradientInner)" fillOpacity={1} />
                  <Area type="monotone" dataKey="lower" stroke="none" fill="white" fillOpacity={1} />
                  <Area type="monotone" dataKey="point" stroke="hsl(var(--chart-1))" strokeWidth={2} fill="url(#forecastGradientInner)" fillOpacity={1} />
                </AreaChart>
              </ChartContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-muted-foreground">
                Not enough data to generate forecast.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {forecast && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Projected Total ({horizon}d)</p>
                  <p className="text-2xl font-bold">${forecast.point.reduce((a, b) => a + b, 0).toFixed(2)}</p>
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
                  <p className="text-sm text-muted-foreground">Best Case ({horizon}d)</p>
                  <p className="text-2xl font-bold text-green-700">${forecast.lower.reduce((a, b) => a + b, 0).toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Worst Case ({horizon}d)</p>
                  <p className="text-2xl font-bold text-red-700">${forecast.upper.reduce((a, b) => a + b, 0).toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {anomalies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Cost Anomalies
            </CardTitle>
            <CardDescription>Unusual cost patterns detected in the last 90 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {anomalies.map((anomaly, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <Badge variant={anomaly.type === 'spike' ? 'destructive' : 'default'}>
                      {anomaly.type === 'spike' ? 'Spike' : 'Drop'}
                    </Badge>
                    <div>
                      <p className="font-medium">{anomaly.date}</p>
                      <p className="text-sm text-muted-foreground">
                        Expected: ${anomaly.expected.toFixed(2)} | Deviation: {anomaly.deviation.toFixed(1)} sigma
                      </p>
                    </div>
                  </div>
                  <p className="text-lg font-semibold">${anomaly.cost.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
