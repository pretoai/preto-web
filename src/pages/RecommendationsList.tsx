import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Lightbulb, TrendingDown, ArrowRight, CheckCircle, Loader2, RefreshCw, BarChart3, Zap, Search, FileText, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import RecommendationInsights from '@/components/RecommendationInsights';
import { getRecommendations, getRecommendationsSummary, generateRecommendations, getKPIData } from '@/services/api';
import { Recommendation } from '@/types/types';

export default function RecommendationsList() {
  const { toast } = useToast();
  const ph = usePostHog();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [generating, setGenerating] = useState(false);

  const [activeTab, setActiveTab] = useState<'active' | 'implemented' | 'dismissed' | 'snoozed'>('active');
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [sortBy, setSortBy] = useState<'savings' | 'effort'>('savings');

  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [summary, setSummary] = useState<{ active_count: number; total_savings: number } | null>(null);
  const [totalRequests, setTotalRequests] = useState<number | null>(null);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // Fetch total request count for insufficient-data check
  useEffect(() => {
    getKPIData({}).then((kpi) => setTotalRequests(kpi.total_requests)).catch(() => {});
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [recs, summaryData] = await Promise.all([
        getRecommendations(activeTab),
        getRecommendationsSummary(),
      ]);
      setRecommendations(recs);
      setSummary(summaryData);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateRecommendations = async () => {
    ph?.capture(Events.RECOMMENDATIONS_GENERATED);
    setGenerating(true);
    try {
      const result = await generateRecommendations();
      toast({
        title: 'Recommendations generated',
        description: `Generated ${result.count} new optimization opportunities.`,
      });
      await fetchData();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to generate recommendations',
        variant: 'destructive',
      });
    } finally {
      setGenerating(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const filteredRecs = recommendations
    .filter(rec => filter === 'all' || rec.severity === filter)
    .sort((a, b) => {
      if (sortBy === 'savings') {
        return b.monthly_savings - a.monthly_savings;
      }
      // Sort by effort: easy < medium < hard
      const effortOrder: Record<string, number> = { easy: 1, medium: 2, hard: 3 };
      return (effortOrder[a.effort] || 2) - (effortOrder[b.effort] || 2);
    });

  const totalSavings = summary?.total_savings || 0;
  const savingsPercentage = totalSavings > 0 ? Math.round((totalSavings / 1000) * 100) : 0;

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'model_downgrade':
        return '⬇️';
      case 'duplicate_caching':
        return '💾';
      case 'rate_limit_waste':
        return '⚡';
      case 'cheaper_embeddings':
        return '🔤';
      case 'prompt_optimization':
        return '✂️';
      case 'retry_storm':
        return '🔄';
      case 'token_waste':
        return '📊';
      case 'off_peak_batch':
        return '🕐';
      case 'model_version_lag':
        return '⬆️';
      case 'context_window_waste':
        return '📏';
      case 'streaming_waste':
        return '🚿';
      case 'cross_provider_savings':
        return '🔀';
      case 'prompt_template_dedup':
        return '📝';
      case 'embedding_dimension_reduction':
        return '📐';
      case 'semantic_caching':
        return '🧠';
      case 'tts_model_downgrade':
        return '🔊';
      case 'tts_duplicate':
        return '🔁';
      case 'context_stuffing':
        return '📦';
      case 'agent_run_anomaly':
        return '🤖';
      default:
        return '💡';
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="py-12">
          <LoadingSpinner />
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="p-6">
          <ErrorMessage message={error.message} onRetry={fetchData} />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Recommendations</h1>
            <p className="text-muted-foreground mt-1">AI-powered cost optimization opportunities</p>
          </div>
          <Button onClick={handleGenerateRecommendations} disabled={generating} variant="outline">
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate New
              </>
            )}
          </Button>
        </div>

        {/* Insights Dashboard */}
        <RecommendationInsights recommendations={recommendations} />

        {/* Summary Card */}
        <Card className="border-success bg-success-light">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Potential Savings</p>
                <p className="text-4xl font-bold text-success">{formatCurrency(totalSavings)}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {savingsPercentage}% reduction • {recommendations.length} opportunities
                </p>
              </div>
              <div className="hidden md:flex items-center space-x-4">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-danger flex items-center justify-center mb-2">
                    <span className="text-2xl font-bold text-white">
                      {recommendations.filter(r => r.severity === 'high').length}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">High</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-warning flex items-center justify-center mb-2">
                    <span className="text-2xl font-bold text-white">
                      {recommendations.filter(r => r.severity === 'medium').length}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">Medium</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-info flex items-center justify-center mb-2">
                    <span className="text-2xl font-bold text-white">
                      {recommendations.filter(r => r.severity === 'low').length}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">Low</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as typeof activeTab); ph?.capture(Events.RECOMMENDATION_STATUS_FILTER_CHANGED, { status: v }); }}>
          <TabsList className="inline-flex w-auto">
            <TabsTrigger value="active">
              Active {activeTab === 'active' && recommendations.length > 0 && `(${recommendations.length})`}
            </TabsTrigger>
            <TabsTrigger value="implemented">
              Implemented
            </TabsTrigger>
            <TabsTrigger value="snoozed">
              Snoozed
            </TabsTrigger>
            <TabsTrigger value="dismissed">
              Dismissed
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-6 mt-6">
            {/* Filters */}
            <div className="flex flex-wrap gap-4">
              <Select value={filter} onValueChange={(v) => { setFilter(v as typeof filter); ph?.capture(Events.RECOMMENDATION_SEVERITY_FILTER_CHANGED, { severity: v }); }}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Impact Levels</SelectItem>
                  <SelectItem value="high">High Impact</SelectItem>
                  <SelectItem value="medium">Medium Impact</SelectItem>
                  <SelectItem value="low">Low Impact</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="savings">Sort by Savings</SelectItem>
                  <SelectItem value="ease">Sort by Ease</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Recommendations List */}
            {filteredRecs.length > 0 ? (
              <div className="space-y-4">
                {filteredRecs.map((rec) => (
                  <Card key={rec.id} className="border-border hover:border-brand-primary transition-colors">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="text-4xl">{getRecommendationIcon(rec.type)}</div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <Badge
                                className={
                                  rec.severity === 'high'
                                    ? 'bg-danger text-white'
                                    : rec.severity === 'medium'
                                    ? 'bg-warning text-white'
                                    : 'bg-info text-white'
                                }
                              >
                                {rec.severity} impact
                              </Badge>
                              <Badge variant="outline">{rec.effort} effort</Badge>
                              <Badge variant="outline">{rec.risk_level} risk</Badge>
                            </div>
                            <h3 className="text-xl font-semibold text-foreground mb-2">{rec.title}</h3>
                            <p className="text-muted-foreground mb-3">{rec.description}</p>
                            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                              <span>{rec.affected_requests.toLocaleString()} requests affected</span>
                              {rec.remind_at && (
                                <span className="text-warning">• Snoozed until {new Date(rec.remind_at).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right ml-6">
                          <div className="flex items-center space-x-2 mb-2">
                            <TrendingDown className="w-5 h-5 text-success" />
                            <span className="text-2xl font-bold text-success">
                              {formatCurrency(rec.monthly_savings)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mb-4">per month</p>
                          <Button asChild>
                            <Link to={`/recommendations/${rec.id}`}>
                              View Details
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : recommendations.length === 0 && activeTab === 'active' ? (
              totalRequests !== null && totalRequests < 100 ? (
                // Insufficient data — show progress card
                <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
                  <CardContent className="py-8">
                    <div className="text-center max-w-md mx-auto space-y-6">
                      <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center mx-auto">
                        <BarChart3 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-foreground mb-2">Collecting usage data</h3>
                        <p className="text-muted-foreground">
                          We need at least 100 requests to generate meaningful recommendations.
                        </p>
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-medium text-foreground">{totalRequests} / 100 requests</span>
                        </div>
                        <Progress value={Math.min((totalRequests / 100) * 100, 100)} className="h-3" />
                      </div>

                      {/* What we'll look for */}
                      <div className="text-left bg-background rounded-lg p-4 border border-border">
                        <p className="text-sm font-medium text-foreground mb-3">What we'll look for:</p>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                          <li className="flex items-center gap-2">
                            <TrendingDown className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            Model downgrades for simpler tasks
                          </li>
                          <li className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            Caching opportunities for duplicate prompts
                          </li>
                          <li className="flex items-center gap-2">
                            <Search className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            Max token optimization
                          </li>
                          <li className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            Error and retry patterns
                          </li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-border">
                  <CardContent className="py-12">
                    <div className="text-center max-w-md mx-auto">
                      <CheckCircle className="w-16 h-16 mx-auto mb-4 text-success" />
                      <h3 className="text-xl font-semibold text-foreground mb-2">No active recommendations</h3>
                      <p className="text-muted-foreground mb-6">
                        Your usage looks efficient! Generate new recommendations to discover optimization opportunities.
                      </p>
                      <Button onClick={handleGenerateRecommendations} disabled={generating}>
                        {generating ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Generate Recommendations
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            ) : filteredRecs.length === 0 && recommendations.length > 0 ? (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center">
                    <Lightbulb className="w-16 h-16 mx-auto mb-4 text-muted-foreground/40" />
                    <p className="text-muted-foreground">No recommendations match your current filters</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center">
                    <Lightbulb className="w-16 h-16 mx-auto mb-4 text-muted-foreground/40" />
                    <h3 className="text-xl font-semibold text-foreground mb-2">No {activeTab} recommendations</h3>
                    <p className="text-muted-foreground">You have no {activeTab} recommendations at this time.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
