import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Events } from '@/lib/analytics/events';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertCircle, Check, ArrowLeft, Clock, Loader2, X, Share2, ChevronDown,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import { useAuth } from '@/contexts/AuthContext';
import { getRecommendation, updateRecommendationStatus } from '@/services/api';
import type { Recommendation } from '@/types/types';
import SummaryCards from '@/components/recommendation-detail/SummaryCards';
import CostImpactSection from '@/components/recommendation-detail/CostImpactSection';
import RisksTradeoffs from '@/components/recommendation-detail/RisksTradeoffs';
import ImplementationGuide from '@/components/recommendation-detail/ImplementationGuide';
import AffectedRequests from '@/components/recommendation-detail/AffectedRequests';
import StickyActionBar from '@/components/recommendation-detail/StickyActionBar';
import TrendChart from '@/components/recommendation-detail/TrendChart';
import ImpactBreakdown from '@/components/recommendation-detail/ImpactBreakdown';
import PostImplementationChart from '@/components/recommendation-detail/PostImplementationChart';

// Extended recommendation interface for detail view
interface RecommendationDetail extends Recommendation {
  evidence?: Array<{ metric: string; current: string; optimized: string }>;
}

const DISMISS_REASONS: Record<string, string> = {
  not_applicable: 'Not applicable to our use case',
  already_doing: "We're already doing this",
  too_risky: 'Too risky to implement',
  other: 'Other',
};

function formatTimeAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)} month${Math.floor(days / 30) > 1 ? 's' : ''} ago`;
}

export default function RecommendationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const ph = usePostHog();
  const { profile } = useAuth();

  const canAct = profile?.role !== 'viewer';
  const totalPotentialSavings = (location.state as any)?.totalSavings as number | undefined;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [recommendation, setRecommendation] = useState<RecommendationDetail | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Dialog open state (controlled, so both header and sticky bar can open them)
  const [showImplementDialog, setShowImplementDialog] = useState(false);
  const [showSnoozeDialog, setShowSnoozeDialog] = useState(false);
  const [showDismissDialog, setShowDismissDialog] = useState(false);

  // Snooze
  const [snoozeDays, setSnoozeDays] = useState('7');

  // Dismiss with radio buttons
  const [dismissRadio, setDismissRadio] = useState('not_applicable');
  const [dismissOther, setDismissOther] = useState('');

  // Share
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    if (id) fetchRecommendation();
  }, [id]);

  const fetchRecommendation = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getRecommendation(id);
      setRecommendation(data as RecommendationDetail);
      ph?.capture(Events.RECOMMENDATION_VIEWED, {
        recommendation_id: id,
        rec_type: (data as RecommendationDetail).type,
      });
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
      toast({ title: 'Marked as implemented', description: "We'll track your savings over time." });
      navigate('/recommendations');
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed to update status', variant: 'destructive' });
    } finally {
      setActionLoading(false);
      setShowImplementDialog(false);
    }
  };

  const handleSnooze = async (days?: number) => {
    if (!id) return;
    const d = days ?? parseInt(snoozeDays);
    setActionLoading(true);
    try {
      const remindDate = new Date();
      remindDate.setDate(remindDate.getDate() + d);
      await updateRecommendationStatus(id, 'snoozed', { remind_at: remindDate.toISOString() });
      ph?.capture(Events.RECOMMENDATION_STATUS_UPDATED, { recommendation_id: id, status: 'snoozed' });
      toast({ title: 'Recommendation snoozed', description: `You'll be reminded in ${d} days.` });
      navigate('/recommendations');
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed to snooze', variant: 'destructive' });
    } finally {
      setActionLoading(false);
      setShowSnoozeDialog(false);
    }
  };

  const handleDismiss = async () => {
    if (!id) return;
    const reason = dismissRadio === 'other' ? dismissOther : DISMISS_REASONS[dismissRadio];
    setActionLoading(true);
    try {
      await updateRecommendationStatus(id, 'dismissed', { dismissed_reason: reason });
      ph?.capture(Events.RECOMMENDATION_STATUS_UPDATED, { recommendation_id: id, status: 'dismissed' });
      toast({ title: 'Recommendation dismissed' });
      navigate('/recommendations');
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed to dismiss', variant: 'destructive' });
    } finally {
      setActionLoading(false);
      setShowDismissDialog(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // clipboard unavailable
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
                <p className="text-muted-foreground">
                  This recommendation no longer exists. It may have been auto-dismissed because the underlying pattern changed.
                </p>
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

  const hasEvidence = recommendation.evidence && recommendation.evidence.length > 0;
  const lookbackDays = (recommendation.raw_evidence?.lookback_days as number) ?? 30;
  const timeAgo = formatTimeAgo(recommendation.created_at);

  return (
    <AppLayout>
      {/* Main content with bottom padding to clear the sticky action bar */}
      <div className="p-6 space-y-6 pb-24 max-w-screen-xl mx-auto">

        {/* ── Header ── */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Left: back + freshness */}
          <div className="flex items-center gap-4 flex-wrap">
            <Button variant="ghost" onClick={() => navigate('/recommendations')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Recommendations
            </Button>
            <span className="text-xs text-muted-foreground hidden sm:block">
              Based on {lookbackDays}-day lookback · Updated {timeAgo}
            </span>
          </div>

          {/* Right: share + actions */}
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Share2 className="w-4 h-4 mr-2" />
                  {shareCopied ? 'Copied!' : 'Share'}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleCopyLink}>
                  Copy link
                </DropdownMenuItem>
                <DropdownMenuItem disabled>
                  Export as PDF (coming soon)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {recommendation.status === 'active' && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" disabled={!canAct}>
                            Actions
                            <ChevronDown className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setShowImplementDialog(true)}>
                            <Check className="w-4 h-4 mr-2" />
                            Mark as Implemented
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setShowSnoozeDialog(true)}>
                            <Clock className="w-4 h-4 mr-2" />
                            Snooze
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setShowDismissDialog(true)}
                            className="text-destructive focus:text-destructive"
                          >
                            <X className="w-4 h-4 mr-2" />
                            Dismiss
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </span>
                  </TooltipTrigger>
                  {!canAct && (
                    <TooltipContent>Only workspace admins can perform this action.</TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>

        {/* ── Status banner for non-active recommendations ── */}
        {recommendation.status !== 'active' && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-muted border border-border text-muted-foreground">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <div>
              <span className="capitalize font-medium">{recommendation.status}</span>
              {recommendation.dismissed_reason && (
                <span className="text-sm ml-2">— {recommendation.dismissed_reason}</span>
              )}
              {recommendation.remind_at && (
                <span className="text-sm ml-2">
                  — Reminder: {new Date(recommendation.remind_at).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── Title + Badges ── */}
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

        {/* ── Section 1: Summary Cards ── */}
        <SummaryCards
          monthly_savings={recommendation.monthly_savings}
          affected_requests={recommendation.affected_requests}
          savings_percentage={recommendation.savings_percentage}
          effort={recommendation.effort}
          rec_type={recommendation.type}
        />

        {/* ── Section 2: Cost Impact Analysis ── */}
        <CostImpactSection
          monthly_savings={recommendation.monthly_savings}
          savings_percentage={recommendation.savings_percentage}
          total_potential_savings={totalPotentialSavings}
        />

        {/* ── Section 3: What We Found ── */}
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">What We Found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-foreground leading-relaxed">{recommendation.description}</p>
          </CardContent>
        </Card>

        {/* ── Section 4: Risks & Tradeoffs ── */}
        <RisksTradeoffs
          rec_type={recommendation.type}
          risk_level={recommendation.risk_level}
        />

        {/* ── Section 5: Implementation Guide ── */}
        {recommendation.implementation_guide && (
          <ImplementationGuide implementation_guide={recommendation.implementation_guide} />
        )}

        {/* ── Semantic Caching: Cluster Details ── */}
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

        {/* ── Section 6: Supporting Evidence ── */}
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
                      <TableCell className="text-green-600 dark:text-green-400 font-semibold">
                        {item.optimized}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* ── Section 7: Trend Chart ── */}
        <TrendChart recommendationId={recommendation.id} />

        {/* ── Section 8: Impact Breakdown ── */}
        <ImpactBreakdown recommendation={recommendation} />

        {/* ── Section 9: Affected Requests ── */}
        <AffectedRequests recommendation={recommendation} />

        {/* ── Section 10: Post-Implementation Tracking (implemented only) ── */}
        {recommendation.status === 'implemented' && (
          <PostImplementationChart recommendationId={recommendation.id} />
        )}

      </div>

      {/* ── Sticky Action Bar ── */}
      <StickyActionBar
        status={recommendation.status}
        canAct={canAct}
        actionLoading={actionLoading}
        onImplemented={() => setShowImplementDialog(true)}
        onSnooze={(days) => handleSnooze(days)}
        onDismiss={() => setShowDismissDialog(true)}
      />

      {/* ── Implement Dialog ── */}
      <AlertDialog open={showImplementDialog} onOpenChange={setShowImplementDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark as Implemented?</AlertDialogTitle>
            <AlertDialogDescription>
              We'll track your savings over time and show the impact on your dashboard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkImplemented}
              disabled={actionLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {actionLoading ? 'Updating...' : 'Confirm'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Snooze Dialog ── */}
      <AlertDialog open={showSnoozeDialog} onOpenChange={setShowSnoozeDialog}>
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
            <AlertDialogAction onClick={() => handleSnooze()} disabled={actionLoading}>
              {actionLoading ? 'Snoozing...' : 'Snooze'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Dismiss Dialog ── */}
      <AlertDialog open={showDismissDialog} onOpenChange={setShowDismissDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dismiss Recommendation?</AlertDialogTitle>
            <AlertDialogDescription>
              Help us improve by telling us why this doesn't apply:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4 space-y-3">
            <RadioGroup value={dismissRadio} onValueChange={setDismissRadio} className="space-y-2">
              {Object.entries(DISMISS_REASONS).map(([value, label]) => (
                <div key={value} className="flex items-center space-x-2">
                  <RadioGroupItem value={value} id={`dismiss-${value}`} />
                  <Label htmlFor={`dismiss-${value}`} className="font-normal cursor-pointer">
                    {label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            {dismissRadio === 'other' && (
              <Textarea
                placeholder="Please describe..."
                value={dismissOther}
                onChange={(e) => setDismissOther(e.target.value)}
                className="mt-2"
                rows={3}
              />
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDismiss}
              disabled={actionLoading || (dismissRadio === 'other' && !dismissOther.trim())}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoading ? 'Dismissing...' : 'Confirm Dismiss'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
