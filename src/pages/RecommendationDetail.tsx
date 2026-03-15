import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertCircle, Check, TrendingDown, ArrowLeft, Clock, Loader2 } from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState('overview');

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

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'secondary';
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

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Back button */}
        <Button variant="ghost" onClick={() => navigate('/recommendations')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Recommendations
        </Button>

        {/* Header */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <Badge variant={getSeverityColor(recommendation.severity) as any}>
              {recommendation.severity} impact
            </Badge>
            <Badge variant="outline">{recommendation.effort} effort</Badge>
            <Badge variant="outline">{recommendation.risk_level} risk</Badge>
            <Badge variant="secondary" className="capitalize">{recommendation.status}</Badge>
          </div>
          <h1 className="text-3xl font-bold text-foreground">{recommendation.title}</h1>
          <p className="text-muted-foreground mt-2">{recommendation.description}</p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50 dark:from-green-950/20 to-transparent">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Monthly Savings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <TrendingDown className="w-5 h-5 text-green-600" />
                <span className="text-2xl font-bold text-green-600">
                  {formatCurrency(recommendation.monthly_savings)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">potential cost reduction</p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Affected Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-foreground">{recommendation.affected_requests.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground mt-1">requests per month</p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Risk Level</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-foreground capitalize">{recommendation.risk_level}</p>
              <p className="text-xs text-muted-foreground mt-1">quality impact</p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Implementation</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-foreground capitalize">{recommendation.effort}</p>
              <p className="text-xs text-muted-foreground mt-1">effort required</p>
            </CardContent>
          </Card>
        </div>

        {/* Details Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-muted">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="implementation">Implementation</TabsTrigger>
            <TabsTrigger value="evidence">Evidence</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>What We Found</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-foreground">
                  {recommendation.description}
                </p>
                <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 p-4 rounded-lg">
                  <h4 className="font-semibold text-foreground mb-2">Key Findings:</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-foreground">
                    <li>{recommendation.affected_requests.toLocaleString()} requests could be optimized</li>
                    <li>Potential monthly savings: {formatCurrency(recommendation.monthly_savings)}</li>
                    <li>Implementation effort: {recommendation.effort}</li>
                    <li>Risk level: {recommendation.risk_level}</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {(recommendation.quality_impact || recommendation.rollback_difficulty || recommendation.testing_recommendation) && (
              <Card className="border-border">
                <CardHeader>
                  <CardTitle>Risk Assessment</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {recommendation.quality_impact && (
                    <div className="flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground mb-1">Quality Impact</h4>
                        <p className="text-sm text-foreground">
                          {recommendation.quality_impact}
                        </p>
                      </div>
                    </div>
                  )}
                  {recommendation.rollback_difficulty && (
                    <div className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-green-600 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground mb-1">Rollback Difficulty</h4>
                        <p className="text-sm text-foreground">
                          {recommendation.rollback_difficulty}
                        </p>
                      </div>
                    </div>
                  )}
                  {recommendation.testing_recommendation && (
                    <div className="flex items-start space-x-3">
                      <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground mb-1">Testing Recommendation</h4>
                        <p className="text-sm text-foreground">
                          {recommendation.testing_recommendation}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="implementation" className="space-y-6 mt-6">
            {recommendation.implementation_guide ? (
              <Card className="border-border">
                <CardHeader>
                  <CardTitle>Implementation Guide</CardTitle>
                  <CardDescription>Code examples to implement this optimization</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm text-gray-100 font-mono">
                      <code>{recommendation.implementation_guide}</code>
                    </pre>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground/60" />
                    <p className="text-muted-foreground">Implementation guide not available for this recommendation</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="evidence" className="space-y-6 mt-6">
            {recommendation.evidence && recommendation.evidence.length > 0 ? (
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
                      {recommendation.evidence.map((item, idx) => (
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
            ) : (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground/60" />
                    <p className="text-muted-foreground">Supporting evidence not available for this recommendation</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Actions */}
        {recommendation.status === 'active' && (
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-3">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button disabled={actionLoading}>
                      <Check className="w-4 h-4 mr-2" />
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
                        {actionLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          'Confirm'
                        )}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" disabled={actionLoading}>
                      Dismiss
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Dismiss Recommendation?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This recommendation will be moved to your dismissed list. You can optionally provide a reason.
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
                      <AlertDialogAction onClick={handleDismiss} disabled={actionLoading}>
                        {actionLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Dismissing...
                          </>
                        ) : (
                          'Dismiss'
                        )}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" disabled={actionLoading}>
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
                        {actionLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Snoozing...
                          </>
                        ) : (
                          'Snooze'
                        )}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        )}

        {recommendation.status !== 'active' && (
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-3 text-muted-foreground">
                <AlertCircle className="w-5 h-5" />
                <p>
                  This recommendation has been {recommendation.status}.
                  {recommendation.dismissed_reason && (
                    <span className="block text-sm mt-1">Reason: {recommendation.dismissed_reason}</span>
                  )}
                  {recommendation.remind_at && (
                    <span className="block text-sm mt-1">
                      Reminder scheduled for: {new Date(recommendation.remind_at).toLocaleDateString()}
                    </span>
                  )}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
