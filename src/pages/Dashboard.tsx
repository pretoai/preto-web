import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Activity, Zap, Lightbulb, Clock, Tag, Wrench, X } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell, Pie, PieChart, Bar, BarChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

// Hardcoded mock data
const mockKPIData = {
  total_spend: 1247.83,
  spend_change: 12.5,
  total_requests: 45678,
  requests_change: 8.3,
  avg_cost_per_request: 0.0273,
  cost_change: -3.2,
  available_savings: 312.50,
};

const mockDailySpend = [
  { date: '2026-02-01', 'gpt-4': 45.20, 'gpt-3.5-turbo': 12.30, 'gpt-4-turbo': 28.50 },
  { date: '2026-02-02', 'gpt-4': 52.10, 'gpt-3.5-turbo': 15.20, 'gpt-4-turbo': 31.20 },
  { date: '2026-02-03', 'gpt-4': 48.30, 'gpt-3.5-turbo': 13.80, 'gpt-4-turbo': 29.10 },
  { date: '2026-02-04', 'gpt-4': 55.40, 'gpt-3.5-turbo': 16.50, 'gpt-4-turbo': 33.80 },
  { date: '2026-02-05', 'gpt-4': 51.20, 'gpt-3.5-turbo': 14.90, 'gpt-4-turbo': 30.50 },
];

const mockModelBreakdown = [
  { name: 'gpt-4', requests: 12500, tokens: 2500000, cost: 625.00, percentage: 50.1, color: '#635BFF' },
  { name: 'gpt-4-turbo', requests: 8200, tokens: 1640000, cost: 328.00, percentage: 26.3, color: '#8B7FFF' },
  { name: 'gpt-3.5-turbo', requests: 24978, tokens: 1498680, cost: 294.83, percentage: 23.6, color: '#B8AFFF' },
];

const mockFeatureBreakdown = [
  { name: 'chat-completion', requests: 18500, tokens: 3700000, cost: 555.00, percentage: 44.5 },
  { name: 'code-generation', requests: 12300, tokens: 2460000, cost: 369.00, percentage: 29.6 },
  { name: 'summarization', requests: 8900, tokens: 1780000, cost: 213.60, percentage: 17.1 },
  { name: 'translation', requests: 5978, tokens: 898680, cost: 110.23, percentage: 8.8 },
];

const mockRecommendations = [
  {
    id: '1',
    type: 'model_downgrade',
    title: 'Switch simple tasks to GPT-3.5 Turbo',
    description: '8,234 requests with <500 tokens could use a cheaper model',
    severity: 'high' as const,
    monthly_savings: 156.80,
    affected_requests: 8234,
    effort: 'easy' as const,
    risk_level: 'low' as const,
  },
  {
    id: '2',
    type: 'duplicate_caching',
    title: 'Cache duplicate prompts',
    description: '2,145 identical prompts detected in the last 7 days',
    severity: 'medium' as const,
    monthly_savings: 89.40,
    affected_requests: 2145,
    effort: 'medium' as const,
    risk_level: 'low' as const,
  },
  {
    id: '3',
    type: 'prompt_optimization',
    title: 'Optimize bloated prompts',
    description: '1,523 prompts exceed 2000 tokens with repetitive content',
    severity: 'medium' as const,
    monthly_savings: 66.30,
    affected_requests: 1523,
    effort: 'hard' as const,
    risk_level: 'medium' as const,
  },
];

const mockRecentRequests = [
  { id: '1', timestamp: '2026-02-05T14:32:15Z', model: 'gpt-4', input_tokens: 450, output_tokens: 320, cost: 0.0385, feature: 'chat-completion', status: 200 },
  { id: '2', timestamp: '2026-02-05T14:31:42Z', model: 'gpt-3.5-turbo', input_tokens: 280, output_tokens: 150, cost: 0.0086, feature: 'summarization', status: 200 },
  { id: '3', timestamp: '2026-02-05T14:30:18Z', model: 'gpt-4-turbo', input_tokens: 620, output_tokens: 480, cost: 0.0550, feature: 'code-generation', status: 200 },
  { id: '4', timestamp: '2026-02-05T14:29:05Z', model: 'gpt-4', input_tokens: 380, output_tokens: 290, cost: 0.0335, feature: 'translation', status: 200 },
  { id: '5', timestamp: '2026-02-05T14:27:33Z', model: 'gpt-3.5-turbo', input_tokens: 195, output_tokens: 120, cost: 0.0063, feature: 'chat-completion', status: 200 },
];

export default function Dashboard() {
  const [dateRange, setDateRange] = useState<'today' | '7d' | 'month' | '30d'>('month');
  const [showBanner, setShowBanner] = useState(true);
  const { onboardingComplete } = useAuth();
  const navigate = useNavigate();
  
  const kpiData = mockKPIData;
  const dailySpend = mockDailySpend;
  const modelBreakdown = mockModelBreakdown;
  const featureBreakdown = mockFeatureBreakdown;
  const recommendations = mockRecommendations;
  const recentRequests = mockRecentRequests;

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
      <div className="p-6 space-y-6">
        {/* Finish Setup Banner */}
        {!onboardingComplete && showBanner && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Wrench className="w-5 h-5 text-blue-600" />
              <p className="text-sm text-gray-700">
                Finish setting up Preto to start tracking costs.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                onClick={() => navigate('/onboarding/connect')}
                className="bg-brand-primary hover:bg-brand-primary-hover"
              >
                Complete Setup →
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowBanner(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">Monitor your AI API costs and usage</p>
          </div>
          <Select value={dateRange} onValueChange={(v) => setDateRange(v as typeof dateRange)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-gray-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Spend</CardTitle>
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCurrency(kpiData.total_spend)}</div>
              <div className="flex items-center mt-1 text-xs">
                {kpiData.spend_change >= 0 ? (
                  <TrendingUp className="w-3 h-3 text-danger mr-1" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-success mr-1" />
                )}
                <span className={kpiData.spend_change >= 0 ? 'text-danger' : 'text-success'}>
                  {formatPercentage(kpiData.spend_change)}
                </span>
                <span className="text-gray-500 ml-1">vs last period</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Requests</CardTitle>
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <Activity className="w-4 h-4 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatNumber(kpiData.total_requests)}</div>
              <div className="flex items-center mt-1 text-xs">
                {kpiData.requests_change >= 0 ? (
                  <TrendingUp className="w-3 h-3 text-brand-primary mr-1" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-gray-400 mr-1" />
                )}
                <span className="text-gray-500">
                  {formatPercentage(kpiData.requests_change)} vs last period
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Avg Cost/Request</CardTitle>
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <Zap className="w-4 h-4 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{formatCurrency(kpiData.avg_cost_per_request)}</div>
              <div className="flex items-center mt-1 text-xs">
                {kpiData.cost_change >= 0 ? (
                  <TrendingUp className="w-3 h-3 text-danger mr-1" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-success mr-1" />
                )}
                <span className={kpiData.cost_change >= 0 ? 'text-danger' : 'text-success'}>
                  {formatPercentage(kpiData.cost_change)}
                </span>
                <span className="text-gray-500 ml-1">vs last period</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-success bg-success-light">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Available Savings</CardTitle>
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-success" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{formatCurrency(kpiData.available_savings)}</div>
              <p className="text-xs text-gray-600 mt-1">
                {recommendations.length} optimization{recommendations.length !== 1 ? 's' : ''} available
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Spend Over Time - Full Width */}
        <Card className="border-gray-200 bg-white">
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
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Charts Row - Cost by Model and Cost by Feature */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost by Model */}
          <Card className="border-gray-200 bg-white">
            <CardHeader>
              <CardTitle>Cost by Model</CardTitle>
              <CardDescription>Spend distribution across AI models</CardDescription>
            </CardHeader>
            <CardContent>
              {modelBreakdown.length > 0 ? (
                <div className="flex items-center justify-center">
                  <ChartContainer
                    config={{
                      cost: {
                        label: 'Cost',
                        color: 'hsl(var(--chart-1))',
                      },
                    }}
                    className="h-[300px] w-full"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={modelBreakdown}
                          dataKey="cost"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label={(entry) => `${entry.name}: ${entry.percentage.toFixed(1)}%`}
                        >
                          {modelBreakdown.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-gray-500">
                  No data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cost by Feature */}
          <Card className="border-gray-200 bg-white">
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
                      <Bar dataKey="cost" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-center px-4">
                  <Tag className="w-12 h-12 text-gray-300 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Tag your requests to see cost by feature</h3>
                  <p className="text-sm text-gray-600">Add the X-Preto-Feature header to your API requests</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Recommendations */}
          <Card className="border-gray-200 bg-white">
            <CardHeader>
              <CardTitle>Top Recommendations</CardTitle>
              <CardDescription>High-impact cost optimization opportunities</CardDescription>
            </CardHeader>
            <CardContent>
              {recommendations.length > 0 ? (
                <div className="space-y-4">
                  {recommendations.map((rec) => (
                    <div key={rec.id} className="p-4 rounded-lg border border-gray-200 bg-white hover:border-brand-primary transition-colors">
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
                            <span className="text-sm font-semibold text-gray-900">{rec.title}</span>
                          </div>
                          <p className="text-sm text-gray-600">{rec.description}</p>
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-lg font-bold text-success">{formatCurrency(rec.monthly_savings)}</p>
                          <p className="text-xs text-gray-500">per month</p>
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
                  <Lightbulb className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p className="font-semibold text-gray-900 mb-2">Analyzing your usage...</p>
                  <p className="text-sm">We need at least 100 requests to generate recommendations</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="border-gray-200 bg-white">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest API requests</CardDescription>
            </CardHeader>
            <CardContent>
              {recentRequests.length > 0 ? (
                <div className="space-y-3">
                  {recentRequests.map((req) => (
                    <div key={req.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white hover:border-brand-primary transition-colors">
                      <div className="flex items-center space-x-3">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{req.model}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(req.timestamp).toLocaleTimeString()} • {req.input_tokens + req.output_tokens} tokens
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">{formatCurrency(req.cost)}</p>
                        {req.feature && (
                          <Badge variant="secondary" className="text-xs mt-1 bg-gray-100 text-gray-600">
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
                <div className="py-8 text-center text-gray-500">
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
