import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingDown, CheckCircle, Lightbulb, BarChart3 } from 'lucide-react';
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
  semantic_caching: 'Semantic Caching',
  context_stuffing: 'Context Stuffing',
  tts_model_downgrade: 'TTS Downgrade',
  tts_duplicate: 'TTS Duplicate',
  agent_run_anomaly: 'Agent Anomaly',
  gemini_batch_api_opportunity: 'Gemini Batch',
  gemini_context_caching_signal: 'Gemini Context Cache',
  gemini_flash_lite_downgrade: 'Gemini Flash Lite',
  gemini_long_context_cost: 'Gemini Long Context',
  gemini_thinking_token_waste: 'Gemini Thinking',
};

const CHART_COLORS = [
  '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6', '#2563eb', '#7c3aed',
];

export default function RecommendationInsights({ recommendations }: RecommendationInsightsProps) {
  const { totalSavings, implementedCount, topCategory, chartData, severityCounts } = useMemo(() => {
    const savingsByType: Record<string, number> = {};
    let total = 0;
    let implemented = 0;
    const counts = { high: 0, medium: 0, low: 0 };

    for (const rec of recommendations) {
      const savings = rec.monthly_savings || 0;
      total += savings;

      if (rec.status === 'implemented') {
        implemented++;
      }

      if (rec.severity in counts) {
        counts[rec.severity as keyof typeof counts]++;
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
      severityCounts: counts,
    };
  }, [recommendations]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  const hasSavingsData = totalSavings > 0;

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <TrendingDown className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Potential Savings</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400 tabular-nums">
                  {hasSavingsData ? formatCurrency(totalSavings) : '—'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {hasSavingsData ? 'per month' : 'implement to calculate'}
                </p>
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
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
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
                <p className="text-lg font-bold text-purple-600 dark:text-purple-400 truncate">
                  {topCategory}
                </p>
                <p className="text-xs text-muted-foreground">highest savings potential</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Priority Distribution - replaces the green banner */}
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground mb-3">By Priority</p>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="text-sm font-medium tabular-nums">{severityCounts.high}</span>
                <span className="text-xs text-muted-foreground">High</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                <span className="text-sm font-medium tabular-nums">{severityCounts.medium}</span>
                <span className="text-xs text-muted-foreground">Med</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span className="text-sm font-medium tabular-nums">{severityCounts.low}</span>
                <span className="text-xs text-muted-foreground">Low</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Savings by Type Chart — only show when there's real data */}
      {hasSavingsData && chartData.length > 0 && (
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
                  tick={{ fill: 'currentColor' }}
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
                    color: 'hsl(var(--foreground))',
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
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

      {/* Zero-state: show when recommendations exist but no savings calculated yet */}
      {!hasSavingsData && chartData.length > 0 && (
        <Card className="border-dashed">
          <CardContent className="py-8">
            <div className="flex items-center justify-center gap-4 text-center">
              <div className="p-3 rounded-full bg-muted">
                <BarChart3 className="w-6 h-6 text-muted-foreground" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-foreground">Savings estimates will appear here</p>
                <p className="text-sm text-muted-foreground">
                  Implement a recommendation or send more traffic to calculate potential savings.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
