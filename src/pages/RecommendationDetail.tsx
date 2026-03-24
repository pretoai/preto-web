import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertCircle, Check, TrendingDown, ArrowLeft, Clock, Loader2,
  Activity, Shield, Wrench, X,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getRecommendation, updateRecommendationStatus } from '@/services/api';
import type { Recommendation } from '@/types/types';

// Extended recommendation interface for detail view
interface RecommendationDetail extends Recommendation {
  implementation_guide?: string;
  evidence?: Array<{ metric: string; current: string; optimized: string }>;
  quality_impact?: string;
  rollback_difficulty?: string;
  testing_recommendation?: string;
}

export default function RecommendationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const ph = usePostHog();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [recommendation, setRecommendation] = useState<RecommendationDetail | null>(null);

  const [dismissReason, setDismissReason] = useState('');
  const [snoozeDays, setSnoozeDays] = useState('7');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) {
      fetchRecommendation();
    }
  }, [id]);

  const fetchRecommendation = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getRecommendation(id);
      setRecommendation(data as RecommendationDetail);
      ph?.capture(Events.RECOMMENDATION_VIEWED, { recommendation_id: id, rec_type: (data as RecommendationDetail).type });
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkImplemented = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await updateRecommendationStatus(id, 'implemented');
      ph?.capture(Events.RECOMMENDATION_STATUS_UPDATED, { recommendation_id: id, status: 'implemented' });
      toast({
        title: 'Marked as implemented',
        description: "We'll track your savings over time.",
      });
      navigate('/recommendations');
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update status',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDismiss = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await updateRecommendationStatus(id, 'dismissed', { dismissed_reason: dismissReason });
      ph?.capture(Events.RECOMMENDATION_STATUS_UPDATED, { recommendation_id: id, status: 'dismissed' });
      toast({
        title: 'Recommendation dismissed',
      });
      navigate('/recommendations');
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to dismiss',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSnooze = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const remindDate = new Date();
      remindDate.setDate(remindDate.getDate() + parseInt(snoozeDays));
      await updateRecommendationStatus(id, 'snoozed', { remind_at: remindDate.toISOString() });
      ph?.capture(Events.RECOMMENDATION_STATUS_UPDATED, { recommendation_id: id, status: 'snoozed' });
      toast({
        title: 'Recommendation snoozed',
        description: `You'll be reminded in ${snoozeDays} days.`,
      });
      navigate('/recommendations');
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to snooze',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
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
          <ErrorMessage message={error.message} onRetry={fetchRecommendation} />
        </div>
      </AppLayout>
    );
  }

  if (!recommendation) {
    return (
      <AppLayout>
        <div className="p-6">
          <Card className="border-border">
            <CardContent className="py-12">
              <div className="text-center">
                <p className="text-muted-foreground">Recommendation not found</p>
                <Button onClick={() => navigate('/recommendations')} className="mt-4" variant="outline">
                  Back to Recommendations
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const hasSavings = recommendation.monthly_savings > 0;
  const hasImplementationGuide = !!recommendation.implementation_guide;
  const hasEvidence = recommendation.evidence && recommendation.evidence.length > 0;
  const hasRiskAssessment = recommendation.quality_impact || recommendation.rollback_difficulty || recommendation.testing_recommendation;

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Back + Actions Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate('/recommendations')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Recommendations
          </Button>

          {recommendation.status === 'active' && (
            <div className="flex items-center gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button disabled={actionLoading}>
                    {actionLoading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4 mr-2" />
                    )}
                    Mark as Implemented
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Mark as Implemented?</AlertDialogTitle>
                    <AlertDialogDescription>
                      We'll track your savings over time and show the impact on your dashboard.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleMarkImplemented} disabled={actionLoading}>
                      {actionLoading ? 'Updating...' : 'Confirm'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" disabled={actionLoading}>
                    <Clock className="w-4 h-4 mr-2" />
                    Snooze
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Snooze Recommendation</AlertDialogTitle>
                    <AlertDialogDescription>
                      Temporarily hide this recommendation and get reminded later.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="py-4">
                    <Label htmlFor="snooze-days">Remind me in:</Label>
                    <Select value={snoozeDays} onValueChange={setSnoozeDays}>
                      <SelectTrigger className="mt-2">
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
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleSnooze} disabled={actionLoading}>
                      {actionLoading ? 'Snoozing...' : 'Snooze'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" disabled={actionLoading}>
                    <X className="w-4 h-4 mr-2" />
                    Dismiss
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Dismiss Recommendation?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This recommendation will be moved to your dismissed list.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="py-4">
                    <Label htmlFor="dismiss-reason">Reason (optional)</Label>
                    <Textarea
                      id="dismiss-reason"
                      placeholder="Why are you dismissing this recommendation?"
                      value={dismissReason}
                      onChange={(e) => setDismissReason(e.target.value)}
                      className="mt-2"
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDismiss} disabled={actionLoading} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      {actionLoading ? 'Dismissing...' : 'Dismiss'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>

        {/* Status banner for non-active recommendations */}
        {recommendation.status !== 'active' && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-muted border border-border text-muted-foreground">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <div>
              <span className="capitalize font-medium">{recommendation.status}</span>
              {recommendation.dismissed_reason && (
                <span className="text-sm ml-2">— {recommendation.dismissed_reason}</span>
              )}
              {recommendation.remind_at && (
                <span className="text-sm ml-2">— Reminder: {new Date(recommendation.remind_at).toLocaleDateString()}</span>
              )}
            </div>
          </div>
        )}

        {/* Title + Badges */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <Badge
              className={
                recommendation.severity === 'high'
                  ? 'bg-red-600 text-white'
                  : recommendation.severity === 'medium'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-blue-600 text-white'
              }
            >
              {recommendation.severity} impact
            </Badge>
            <Badge variant="outline">{recommendation.effort} effort</Badge>
            <Badge variant="outline">{recommendation.risk_level} risk</Badge>
          </div>
          <h1 className="text-3xl font-bold text-foreground">{recommendation.title}</h1>
          <p className="text-muted-foreground mt-2 max-w-3xl">{recommendation.description}</p>
        </div>

        {/* Two-Column Layout: Main Content + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Main Content (2/3) */}
          <div className="lg:col-span-2 space-y-6">
            {/* What We Found */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle>What We Found</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground leading-relaxed">
                  {recommendation.description}
                </p>
              </CardContent>
            </Card>

            {/* Implementation Guide */}
            {hasImplementationGuide && (() => {
              const guide = recommendation.implementation_guide!;
              // Parse fenced code blocks by language: ```python ... ``` etc.
              const extractBlock = (lang: string) => {
                const aliases = lang === 'nodejs' ? ['javascript', 'js', 'nodejs', 'node'] : [lang];
                for (const alias of aliases) {
                  const re = new RegExp('```' + alias + '\\s*\\n([\\s\\S]*?)```', 'i');
                  const m = guide.match(re);
                  if (m) return m[1].trim();
                }
                return null;
              };
              const pythonBlock = extractBlock('python');
              const nodeBlock = extractBlock('nodejs');
              const goBlock = extractBlock('go');
              const hasLangBlocks = pythonBlock || nodeBlock || goBlock;

              return (
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle>Implementation Guide</CardTitle>
                    <CardDescription>Code examples to implement this optimization</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {hasLangBlocks ? (
                      <Tabs defaultValue={pythonBlock ? 'python' : nodeBlock ? 'nodejs' : 'go'}>
                        <TabsList className="mb-3">
                          {pythonBlock && <TabsTrigger value="python">Python</TabsTrigger>}
                          {nodeBlock && <TabsTrigger value="nodejs">Node.js</TabsTrigger>}
                          {goBlock && <TabsTrigger value="go">Go</TabsTrigger>}
                        </TabsList>
                        {pythonBlock && (
                          <TabsContent value="python">
                            <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                              <pre className="text-sm text-gray-100 font-mono"><code>{pythonBlock}</code></pre>
                            </div>
                          </TabsContent>
                        )}
                        {nodeBlock && (
                          <TabsContent value="nodejs">
                            <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                              <pre className="text-sm text-gray-100 font-mono"><code>{nodeBlock}</code></pre>
                            </div>
                          </TabsContent>
                        )}
                        {goBlock && (
                          <TabsContent value="go">
                            <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                              <pre className="text-sm text-gray-100 font-mono"><code>{goBlock}</code></pre>
                            </div>
                          </TabsContent>
                        )}
                      </Tabs>
                    ) : (
                      <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                        <pre className="text-sm text-gray-100 font-mono">
                          <code>{guide}</code>
                        </pre>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })()}

            {/* Semantic Caching — Cluster Details */}
            {recommendation.type === 'semantic_caching' && (() => {
              const clusters = recommendation.raw_evidence?.clusters as Array<{
                size: number;
                similarity: number;
                monthly_cost_cents: number;
                representative_prompt: string;
                cache_strategy: string;
              }> | undefined;
              if (!clusters || clusters.length === 0) return null;
              return (
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle>Detected Clusters ({clusters.length})</CardTitle>
                    <CardDescription>Similar prompt groups found in your traffic</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    {clusters.map((cluster, i) => (
                      <details key={i} className="border-b border-border py-2">
                        <summary className="cursor-pointer text-sm font-medium text-foreground">
                          Cluster {i + 1} — {cluster.size} requests ·{' '}
                          {(cluster.similarity * 100).toFixed(0)}% similarity ·{' '}
                          ${(cluster.monthly_cost_cents / 100).toFixed(2)}/mo ·{' '}
                          <span className="text-blue-400">{cluster.cache_strategy} cache</span>
                        </summary>
                        <pre className="text-xs text-muted-foreground mt-2 pl-4 truncate">
                          {cluster.representative_prompt}
                        </pre>
                      </details>
                    ))}
                  </CardContent>
                </Card>
              );
            })()}

            {/* Evidence Table */}
            {hasEvidence && (
              <Card className="border-border">
                <CardHeader>
                  <CardTitle>Supporting Evidence</CardTitle>
                  <CardDescription>Data analysis supporting this recommendation</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Metric</TableHead>
                        <TableHead>Current</TableHead>
                        <TableHead>Optimized</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recommendation.evidence!.map((item, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{item.metric}</TableCell>
                          <TableCell>{item.current}</TableCell>
                          <TableCell className="text-green-600 font-semibold">{item.optimized}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Risk Assessment */}
            {hasRiskAssessment && (
              <Card className="border-border">
                <CardHeader>
                  <CardTitle>Risk Assessment</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {recommendation.quality_impact && (
                    <div className="flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-foreground mb-1">Quality Impact</h4>
                        <p className="text-sm text-muted-foreground">{recommendation.quality_impact}</p>
                      </div>
                    </div>
                  )}
                  {recommendation.rollback_difficulty && (
                    <div className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-foreground mb-1">Rollback Difficulty</h4>
                        <p className="text-sm text-muted-foreground">{recommendation.rollback_difficulty}</p>
                      </div>
                    </div>
                  )}
                  {recommendation.testing_recommendation && (
                    <div className="flex items-start space-x-3">
                      <Clock className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-foreground mb-1">Testing Recommendation</h4>
                        <p className="text-sm text-muted-foreground">{recommendation.testing_recommendation}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Fallback when no implementation guide or evidence */}
            {!hasImplementationGuide && !hasEvidence && !hasRiskAssessment && (
              <Card className="border-dashed border-border">
                <CardContent className="py-8">
                  <div className="text-center text-muted-foreground">
                    <Wrench className="w-8 h-8 mx-auto mb-3 opacity-50" />
                    <p className="text-sm font-medium">Implementation details will appear here</p>
                    <p className="text-sm mt-1">As we collect more data, we'll provide code examples and evidence to help you implement this optimization.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Sidebar Metrics (1/3) */}
          <div className="space-y-4">
            {/* Hero metric: Affected Requests */}
            <Card className="border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 dark:from-blue-950/20 to-transparent">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span className="text-sm font-medium text-muted-foreground">Affected Requests</span>
                </div>
                <p className="text-3xl font-bold text-foreground tabular-nums">
                  {recommendation.affected_requests.toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-1">requests per month</p>
              </CardContent>
            </Card>

            {/* Monthly Savings */}
            <Card className="border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingDown className={`w-5 h-5 ${hasSavings ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`} />
                  <span className="text-sm font-medium text-muted-foreground">Monthly Savings</span>
                </div>
                {hasSavings ? (
                  <>
                    <p className="text-3xl font-bold text-green-600 dark:text-green-400 tabular-nums">
                      {formatCurrency(recommendation.monthly_savings)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">potential cost reduction</p>
                  </>
                ) : (
                  <>
                    <p className="text-2xl font-bold text-muted-foreground">Estimate pending</p>
                    <p className="text-xs text-muted-foreground mt-1">needs more traffic data to calculate</p>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Risk Level */}
            <Card className="border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <Shield className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">Risk Level</span>
                </div>
                <p className="text-2xl font-bold text-foreground capitalize">{recommendation.risk_level}</p>
                <p className="text-xs text-muted-foreground mt-1">quality impact</p>
              </CardContent>
            </Card>

            {/* Implementation Effort */}
            <Card className="border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <Wrench className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">Implementation</span>
                </div>
                <p className="text-2xl font-bold text-foreground capitalize">{recommendation.effort}</p>
                <p className="text-xs text-muted-foreground mt-1">effort required</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
