import { useState, useEffect } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, ArrowRight, TrendingDown, Layers, GitCompare } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { getProviderComparison, getWhatIfAnalysis } from '@/services/api';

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

export default function Comparison() {
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [whatIf, setWhatIf] = useState<WhatIfData | null>(null);
  const [targetProvider, setTargetProvider] = useState<string>('anthropic');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchComparison = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getProviderComparison();
        setComparison(data);
      } catch (err: any) {
        setError(err?.response?.data?.detail || err?.message || 'Failed to load comparison data');
      } finally {
        setLoading(false);
      }
    };
    fetchComparison();
  }, []);

  useEffect(() => {
    const fetchWhatIf = async () => {
      try {
        const data = await getWhatIfAnalysis(targetProvider);
        setWhatIf(data);
      } catch (err) {
        console.error('Failed to fetch what-if analysis:', err);
      }
    };
    fetchWhatIf();
  }, [targetProvider]);

  // Build bar chart data for what-if comparison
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
