import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Lightbulb, TrendingDown, ArrowRight, CheckCircle, Loader2, RefreshCw,
  BarChart3, Zap, Search, AlertTriangle,
  ArrowDownToLine, Database, Timer, Type, Scissors, RotateCcw, PieChart,
  Clock, ArrowUpToLine, Ruler, Droplets, Shuffle, FileText, Minimize2,
  BrainCircuit, Volume2, Repeat, Package, Bot, XCircle, Archive, Expand,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import RecommendationInsights from '@/components/RecommendationInsights';
import { getRecommendations, getRecommendationsSummary, generateRecommendations, getKPIData } from '@/services/api';
import { Recommendation } from '@/types/types';

const RECOMMENDATION_ICONS: Record<string, React.ElementType> = {
  model_downgrade: ArrowDownToLine,
  duplicate_caching: Database,
  rate_limit_waste: Zap,
  cheaper_embeddings: Type,
  prompt_optimization: Scissors,
  retry_storm: RotateCcw,
  token_waste: PieChart,
  off_peak_batch: Clock,
  model_version_lag: ArrowUpToLine,
  context_window_waste: Ruler,
  streaming_waste: Droplets,
  cross_provider_savings: Shuffle,
  prompt_template_dedup: FileText,
  embedding_dimension_reduction: Minimize2,
  semantic_caching: BrainCircuit,
  tts_model_downgrade: Volume2,
  tts_duplicate: Repeat,
  context_stuffing: Package,
  agent_run_anomaly: Bot,
  gemini_flash_lite_downgrade: Zap,
  gemini_batch_api_opportunity: Archive,
  gemini_thinking_token_waste: BrainCircuit,
  gemini_context_caching_signal: Database,
  gemini_long_context_cost: Expand,
};

export default function RecommendationsList() {
  const { toast } = useToast();
  const ph = usePostHog();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [generating, setGenerating] = useState(false);

  const [activeTab, setActiveTab] = useState<'active' | 'implemented' | 'dismissed' | 'snoozed'>('active');
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [sortBy, setSortBy] = useState<'savings' | 'effort' | 'confidence'>('savings');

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

  const CATEGORY_MAP: Record<string, string> = {
    model_downgrade: 'Model Optimization',
    model_version_lag: 'Model Optimization',
    cross_provider_savings: 'Model Optimization',
    tts_model_downgrade: 'Model Optimization',
    duplicate_caching: 'Caching',
    semantic_caching: 'Caching',
    prompt_template_dedup: 'Caching',
    tts_duplicate: 'Caching',
    rate_limit_waste: 'Waste Detection',
    retry_storm: 'Waste Detection',
    token_waste: 'Waste Detection',
    streaming_waste: 'Waste Detection',
    context_window_waste: 'Waste Detection',
    context_stuffing: 'Waste Detection',
    agent_run_anomaly: 'Waste Detection',
    off_peak_batch: 'Cost Allocation',
    cheaper_embeddings: 'Cost Allocation',
    embedding_dimension_reduction: 'Cost Allocation',
    prompt_optimization: 'Cost Allocation',
  };

  const CATEGORY_ORDER = ['Model Optimization', 'Caching', 'Waste Detection', 'Cost Allocation'];
  const CONFIDENCE_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const EFFORT_ORDER: Record<string, number> = { easy: 1, low: 1, medium: 2, hard: 3 };

  const filteredRecs = recommendations
    .filter(rec => filter === 'all' || rec.severity === filter)
    .sort((a, b) => {
      if (sortBy === 'savings') return b.monthly_savings - a.monthly_savings;
      if (sortBy === 'confidence') return (CONFIDENCE_ORDER[a.severity] ?? 1) - (CONFIDENCE_ORDER[b.severity] ?? 1);
      return (EFFORT_ORDER[a.effort] || 2) - (EFFORT_ORDER[b.effort] || 2);
    });

  // Separate experimental (low confidence) from main list
  const mainRecs = filteredRecs.filter(r => r.severity !== 'low');
  const experimentalRecs = filteredRecs.filter(r => r.severity === 'low');

  // Group by category
  const groupedRecs = CATEGORY_ORDER.reduce((acc, cat) => {
    const recs = mainRecs.filter(r => (CATEGORY_MAP[r.type] ?? 'Model Optimization') === cat);
    if (recs.length > 0) acc[cat] = recs;
    return acc;
  }, {} as Record<string, typeof mainRecs>);

  const getRecommendationIcon = (type: string) => {
    return RECOMMENDATION_ICONS[type] || Lightbulb;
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
            {/* Filters — only show when there are items to filter */}
            {recommendations.length > 0 && (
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
                    <SelectItem value="confidence">Sort by Confidence</SelectItem>
                    <SelectItem value="effort">Sort by Ease</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Recommendations List */}
            {filteredRecs.length > 0 ? (
              <div className="space-y-8">
                {/* Grouped main recommendations */}
                {Object.entries(groupedRecs).map(([category, recs]) => (
                  <div key={category} className="space-y-4">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{category}</h3>
                    {recs.map((rec) => {
                      const IconComponent = getRecommendationIcon(rec.type);
                      const hasSavings = rec.monthly_savings > 0;
                      return (
                        <Card
                          key={rec.id}
                          className="border-border hover:border-brand-primary transition-colors cursor-pointer group"
                          onClick={() => navigate(`/recommendations/${rec.id}`, { state: { totalSavings: recommendations.reduce((s, r) => s + r.monthly_savings, 0) } })}
                        >
                          <CardContent className="pt-6">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start space-x-4 flex-1">
                                <div className="p-2.5 rounded-lg bg-muted group-hover:bg-muted/80 transition-colors">
                                  <IconComponent className="w-5 h-5 text-muted-foreground" />
                                </div>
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
                                    {(rec as any).is_ml_enhanced && (
                                      <Badge className="bg-violet-600 text-white text-xs">ML</Badge>
                                    )}
                                  </div>
                                  <h3 className="text-xl font-semibold text-foreground mb-2 group-hover:text-brand-primary transition-colors">
                                    {rec.title}
                                  </h3>
                                  <p className="text-muted-foreground mb-3">{rec.description}</p>
                                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                                    <span>{rec.affected_requests.toLocaleString()} requests affected</span>
                                    {rec.remind_at && (
                                      <span className="text-warning">Snoozed until {new Date(rec.remind_at).toLocaleDateString()}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right ml-6 flex-shrink-0">
                                {hasSavings ? (
                                  <>
                                    <div className="flex items-center space-x-2 mb-1">
                                      <TrendingDown className="w-5 h-5 text-success" />
                                      <span className="text-2xl font-bold text-success tabular-nums">
                                        {formatCurrency(rec.monthly_savings)}
                                      </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mb-4">per month</p>
                                  </>
                                ) : (
                                  <p className="text-sm text-muted-foreground mb-4">Savings TBD</p>
                                )}
                                <Button
                                  size="sm"
                                  className="group-hover:bg-brand-primary group-hover:text-white transition-colors"
                                  onClick={(e) => { e.stopPropagation(); navigate(`/recommendations/${rec.id}`, { state: { totalSavings: recommendations.reduce((s, r) => s + r.monthly_savings, 0) } }); }}
                                >
                                  View Details
                                  <ArrowRight className="w-4 h-4 ml-2" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ))}

                {/* Experimental section — low-confidence recommendations */}
                {experimentalRecs.length > 0 && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Experimental</h3>
                      <p className="text-xs text-muted-foreground mt-1">Lower confidence — treat as exploratory insights</p>
                    </div>
                    {experimentalRecs.map((rec) => {
                      const IconComponent = getRecommendationIcon(rec.type);
                      const hasSavings = rec.monthly_savings > 0;
                      return (
                        <Card
                          key={rec.id}
                          className="border-border border-dashed hover:border-brand-primary transition-colors cursor-pointer group opacity-80"
                          onClick={() => navigate(`/recommendations/${rec.id}`, { state: { totalSavings: recommendations.reduce((s, r) => s + r.monthly_savings, 0) } })}
                        >
                          <CardContent className="pt-6">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start space-x-4 flex-1">
                                <div className="p-2.5 rounded-lg bg-muted group-hover:bg-muted/80 transition-colors">
                                  <IconComponent className="w-5 h-5 text-muted-foreground" />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2 mb-2">
                                    <Badge className="bg-info text-white">low impact</Badge>
                                    <Badge variant="outline">{rec.effort} effort</Badge>
                                    <Badge variant="outline">{rec.risk_level} risk</Badge>
                                  </div>
                                  <h3 className="text-xl font-semibold text-foreground mb-2 group-hover:text-brand-primary transition-colors">
                                    {rec.title}
                                  </h3>
                                  <p className="text-muted-foreground mb-3">{rec.description}</p>
                                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                                    <span>{rec.affected_requests.toLocaleString()} requests affected</span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right ml-6 flex-shrink-0">
                                {hasSavings ? (
                                  <>
                                    <div className="flex items-center space-x-2 mb-1">
                                      <TrendingDown className="w-5 h-5 text-success" />
                                      <span className="text-2xl font-bold text-success tabular-nums">
                                        {formatCurrency(rec.monthly_savings)}
                                      </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mb-4">per month</p>
                                  </>
                                ) : (
                                  <p className="text-sm text-muted-foreground mb-4">Savings TBD</p>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => { e.stopPropagation(); navigate(`/recommendations/${rec.id}`, { state: { totalSavings: recommendations.reduce((s, r) => s + r.monthly_savings, 0) } }); }}
                                >
                                  View Details
                                  <ArrowRight className="w-4 h-4 ml-2" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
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
                          <span className="font-medium text-foreground tabular-nums">{totalRequests} / 100 requests</span>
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
            ) : activeTab === 'implemented' ? (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center max-w-sm mx-auto">
                    <div className="w-14 h-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="w-7 h-7 text-green-600 dark:text-green-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No implemented recommendations yet</h3>
                    <p className="text-sm text-muted-foreground mb-5">
                      When you implement a recommendation, it will appear here so you can track its impact over time.
                    </p>
                    <Button variant="outline" size="sm" onClick={() => setActiveTab('active')}>
                      View active recommendations
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : activeTab === 'snoozed' ? (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center max-w-sm mx-auto">
                    <div className="w-14 h-14 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center mx-auto mb-4">
                      <Clock className="w-7 h-7 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No snoozed recommendations</h3>
                    <p className="text-sm text-muted-foreground">
                      Snooze a recommendation to temporarily hide it. You'll be reminded to revisit it after the snooze period ends.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : activeTab === 'dismissed' ? (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center max-w-sm mx-auto">
                    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                      <Archive className="w-7 h-7 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No dismissed recommendations</h3>
                    <p className="text-sm text-muted-foreground">
                      Recommendations you dismiss will be archived here in case you want to revisit them later.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center">
                    <Lightbulb className="w-16 h-16 mx-auto mb-4 text-muted-foreground/40" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">No {activeTab} recommendations</h3>
                    <p className="text-sm text-muted-foreground">You have no {activeTab} recommendations at this time.</p>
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
