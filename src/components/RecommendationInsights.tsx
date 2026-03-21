import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingDown, CheckCircle, Lightbulb } from 'lucide-react';
import { Recommendation, RecommendationType } from '@/types/types';

interface RecommendationInsightsProps {
  recommendations: Recommendation[];
}

const TYPE_LABELS: Record<RecommendationType, string> = {
  model_downgrade: 'Model Downgrade',
  duplicate_caching: 'Duplicate Caching',
  rate_limit_waste: 'Rate Limit',
  cheaper_embeddings: 'Cheaper Embeddings',
  prompt_optimization: 'Prompt Optimization',
  retry_storm: 'Retry Storm',
  token_waste: 'Token Waste',
  off_peak_batch: 'Batch API',
  model_version_lag: 'Model Upgrade',
  context_window_waste: 'Context Waste',
  streaming_waste: 'Streaming Waste',
  cross_provider_savings: 'Cross-Provider',
  prompt_template_dedup: 'Template Dedup',
  embedding_dimension_reduction: 'Embedding Reduction',
};

const CHART_COLORS = [
  '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#2563eb', '#7c3aed',
];

export default function RecommendationInsights({ recommendations }: RecommendationInsightsProps) {
  const { totalSavings, implementedCount, topCategory, chartData } = useMemo(() => {
    const savingsByType: Record<string, number> = {};
    let total = 0;
    let implemented = 0;

    for (const rec of recommendations) {
      const savings = rec.monthly_savings || 0;
      total += savings;

      if (rec.status === 'implemented') {
        implemented++;
      }

      const label = TYPE_LABELS[rec.type] || rec.type;
      savingsByType[label] = (savingsByType[label] || 0) + savings;
    }

    const sorted = Object.entries(savingsByType)
      .map(([name, savings]) => ({ name, savings }))
      .sort((a, b) => b.savings - a.savings);

    const top = sorted.length > 0 ? sorted[0].name : 'N/A';

    return {
      totalSavings: total,
      implementedCount: implemented,
      topCategory: top,
      chartData: sorted,
    };
  }, [recommendations]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <TrendingDown className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Potential Savings</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(totalSavings)}
                </p>
                <p className="text-xs text-muted-foreground">per month</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Implemented</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {implementedCount}
                </p>
                <p className="text-xs text-muted-foreground">
                  of {recommendations.length} recommendations
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Lightbulb className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Top Category</p>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {topCategory}
                </p>
                <p className="text-xs text-muted-foreground">highest savings potential</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Savings by Type Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Savings by Recommendation Type</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 40)}>
              <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => `$${v}`}
                  fontSize={12}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={140}
                  fontSize={12}
                  tick={{ fill: 'currentColor' }}
                />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), 'Savings']}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="savings" radius={[0, 4, 4, 0]}>
                  {chartData.map((_entry, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
