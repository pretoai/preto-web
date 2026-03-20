import { useState, useEffect } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrendingUp, TrendingDown, AlertTriangle, Calendar, DollarSign } from 'lucide-react';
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

export default function Forecasting() {
  const [horizon, setHorizon] = useState<string>('30');
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [trainingDays, setTrainingDays] = useState<number>(0);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [budgetProjection, setBudgetProjection] = useState<BudgetProjection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [forecastRes, anomalyRes, budgetRes] = await Promise.all([
          getForecast(parseInt(horizon)),
          getForecastAnomalies(),
          getBudgetProjection(),
        ]);
        setForecast(forecastRes.forecast);
        setTrainingDays(forecastRes.training_days);
        setAnomalies(anomalyRes.anomalies);
        setBudgetProjection(budgetRes);
      } catch (err: any) {
        setError(err?.response?.data?.detail || err?.message || 'Failed to load forecast data');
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

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Cost Forecasting</h1>
            <p className="text-muted-foreground mt-1">
              Predictive cost analysis based on {trainingDays} days of historical data
            </p>
          </div>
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
        </div>

        {error && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-amber-700">
                <AlertTriangle className="w-5 h-5" />
                <p className="text-sm">{error}</p>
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

        {/* Forecast Chart */}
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
