import { useState, useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Check, AlertTriangle, ExternalLink, Download } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import { getBillingInfo, createCheckoutSession, downgradePlan, cancelScheduledDowngrade, getCustomerPortal, getInvoices } from '@/services/api';

type PlanTier = 'free' | 'pro' | 'business' | 'scale';

interface BillingInfo {
  current_plan: PlanTier;
  billing_cycle: 'monthly' | 'annual';
  usage: {
    requests_this_month: number;
    requests_limit: number;
    seats_used: number;
    seats_limit: number;
  };
  payment_method?: {
    type: 'card';
    last4: string;
    brand: string;
  };
  next_billing_date?: string;
  downgrade_scheduled?: {
    to_plan: PlanTier;
    effective_date: string;
  };
  subscription?: {
    subscription_id: string;
    provider: string;
    status: string;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
  };
  razorpay_customer_id?: string | null;
}

interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: 'paid' | 'pending' | 'failed';
  invoice_url: string;
}

const PLAN_FEATURES = {
  free: {
    name: 'Free',
    price: 0,
    requests: '10K',
    seats: 1,
    retention: '30 days',
    features: [
      '10,000 requests/month',
      '1 team member',
      '30-day retention',
      'Email alerts only',
      'Basic recommendations',
    ],
  },
  pro: {
    name: 'Pro',
    price: 49,
    requests: '250K',
    seats: 5,
    retention: '90 days',
    features: [
      '250,000 requests/month',
      '5 team members',
      '90-day retention',
      'Email & Slack alerts',
      'Advanced recommendations',
      'Priority support',
    ],
  },
  business: {
    name: 'Business',
    price: 199,
    requests: '2M',
    seats: 'Unlimited',
    retention: '365 days',
    features: [
      '2,000,000 requests/month',
      'Unlimited team members',
      '365-day retention',
      'Email, Slack & Webhook alerts',
      'Custom recommendations',
      'SSO support',
      'CSV export',
      'Dedicated support',
    ],
  },
  scale: {
    name: 'Scale',
    price: 999,
    requests: '10M',
    seats: 'Unlimited',
    retention: '2 years',
    features: [
      '10,000,000 requests/month',
      'Unlimited team members',
      '2-year data retention',
      'SSO/SAML',
      'All webhook types',
      'Auto-routing',
      'Hard budget enforcement',
      'Chargeback reports (CSV + PDF)',
      'Priority email + Slack support (<4h)',
      '1-hour onboarding call',
    ],
  },
};

export default function SettingsBilling() {
  const [billingInfo, setBillingInfo] = useState<BillingInfo | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [showDowngradeModal, setShowDowngradeModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanTier | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCancellingDowngrade, setIsCancellingDowngrade] = useState(false);
  const { profile } = useAuth();
  const ph = usePostHog();
  const { toast } = useToast();

  const isOwner = profile?.role === 'owner';

  useEffect(() => {
    fetchBillingData();
  }, []);

  const fetchBillingData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch real billing info from API
      const billingData = await getBillingInfo();
      const invoicesData = await getInvoices();

      const mappedBillingInfo: BillingInfo = {
        current_plan: billingData.plan as PlanTier,
        billing_cycle: 'monthly',
        usage: {
          requests_this_month: billingData.usage,
          requests_limit: billingData.limit,
          seats_used: billingData.seats,
          seats_limit: billingData.seat_limit,
        },
        downgrade_scheduled: billingData.subscription?.cancel_at_period_end
          ? { to_plan: 'free', effective_date: billingData.subscription.current_period_end ?? '' }
          : undefined,
        next_billing_date: billingData.subscription?.current_period_end ?? undefined,
        subscription: billingData.subscription ?? undefined,
        razorpay_customer_id: billingData.razorpay_customer_id,
      };

      setBillingInfo(mappedBillingInfo);
      setInvoices(invoicesData);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (plan: PlanTier) => {
    if (!isOwner) {
      toast({
        title: 'Permission denied',
        description: 'Only workspace owners can manage billing',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsProcessing(true);

      toast({
        title: 'Redirecting to checkout...',
        description: 'You will be redirected to the payment page',
      });

      // Call backend to create Stripe checkout session
      ph?.capture(Events.BILLING_PLAN_CHECKOUT_STARTED, { plan_tier: plan });
      const { checkout_url } = await createCheckoutSession(plan);
      window.location.href = checkout_url;
    } catch (err) {
      toast({
        title: 'Upgrade failed',
        description: err instanceof Error ? err.message : 'Failed to create checkout session',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDowngradeClick = (plan: PlanTier) => {
    if (!isOwner) {
      toast({
        title: 'Permission denied',
        description: 'Only workspace owners can manage billing',
        variant: 'destructive',
      });
      return;
    }

    setSelectedPlan(plan);
    setShowDowngradeModal(true);
  };

  const confirmDowngrade = async () => {
    if (!selectedPlan) return;

    try {
      setIsProcessing(true);

      // Call backend to schedule downgrade
      await downgradePlan(selectedPlan);
      ph?.capture(Events.BILLING_PLAN_DOWNGRADED, { plan_tier: selectedPlan });

      toast({
        title: 'Downgrade scheduled',
        description: `Your plan will change to ${PLAN_FEATURES[selectedPlan].name} at the end of your billing period`,
      });

      setShowDowngradeModal(false);
      await fetchBillingData();
    } catch (err) {
      toast({
        title: 'Downgrade failed',
        description: err instanceof Error ? err.message : 'Failed to schedule downgrade',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelDowngrade = async () => {
    try {
      setIsCancellingDowngrade(true);
      await cancelScheduledDowngrade();
      toast({
        title: 'Downgrade cancelled',
        description: 'Your plan will continue unchanged',
      });
      await fetchBillingData();
    } catch (err) {
      toast({
        title: 'Failed to cancel downgrade',
        description: err instanceof Error ? err.message : 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsCancellingDowngrade(false);
    }
  };

  const openCustomerPortal = async () => {
    if (!isOwner) {
      toast({
        title: 'Permission denied',
        description: 'Only workspace owners can manage payment methods',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsProcessing(true);

      toast({
        title: 'Opening payment portal...',
        description: 'Opening billing portal...',
      });

      // Call backend to get Customer Portal URL
      ph?.capture(Events.BILLING_PORTAL_OPENED);
      const { portal_url } = await getCustomerPortal();
      if (portal_url) {
        window.location.href = portal_url;
      } else {
        toast({
          title: 'Portal unavailable',
          description: 'Billing portal is not available yet',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Failed to open portal',
        description: err instanceof Error ? err.message : 'Failed to access payment portal',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error.message} onRetry={fetchBillingData} />;
  }

  if (!billingInfo) {
    return <ErrorMessage message="Failed to load billing information" onRetry={fetchBillingData} />;
  }

  const currentPlanInfo = PLAN_FEATURES[billingInfo.current_plan];
  const usagePercentage = (billingInfo.usage.requests_this_month / billingInfo.usage.requests_limit) * 100;

  return (
    <div className="space-y-6">
      {/* Non-owner warning */}
      {!isOwner && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Only workspace owners can manage billing settings. Contact your workspace owner to make changes.
          </AlertDescription>
        </Alert>
      )}

      {/* Downgrade scheduled banner */}
      {billingInfo.downgrade_scheduled && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between gap-4">
            <span>
              Your plan will change to {PLAN_FEATURES[billingInfo.downgrade_scheduled.to_plan].name} on{' '}
              {billingInfo.downgrade_scheduled.effective_date
                ? new Date(billingInfo.downgrade_scheduled.effective_date).toLocaleDateString()
                : 'end of billing period'}
            </span>
            {isOwner && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancelDowngrade}
                disabled={isCancellingDowngrade}
              >
                {isCancellingDowngrade ? 'Cancelling...' : 'Cancel Downgrade'}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Current Plan */}
      <Card>
        <CardHeader>
          <CardTitle>Current Plan</CardTitle>
          <CardDescription>Your subscription details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="text-2xl font-bold">{currentPlanInfo.name} Plan</h3>
                <Badge variant="secondary">Active</Badge>
                {billingInfo.subscription?.status === 'halted' && (
                  <Badge variant="destructive">Payment Failed</Badge>
                )}
                {(billingInfo.subscription?.status === 'cancelled' || billingInfo.subscription?.cancel_at_period_end) && billingInfo.subscription?.status !== 'halted' && (
                  <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-700 dark:text-yellow-400">Cancelling</Badge>
                )}
              </div>
              <p className="text-muted-foreground mb-4">
                {currentPlanInfo.requests} requests • {currentPlanInfo.seats} seats • {currentPlanInfo.retention} retention
              </p>

              {/* Usage Bar */}
              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Requests this month</span>
                    <span className="font-medium">
                      {billingInfo.usage.requests_this_month.toLocaleString()} /{' '}
                      {billingInfo.usage.requests_limit.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-muted rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${usagePercentage > 90 ? 'bg-red-500' : 'bg-primary'}`}
                      style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Team members</span>
                  <span className="font-medium">
                    {billingInfo.usage.seats_used} / {billingInfo.usage.seats_limit}
                  </span>
                </div>
              </div>
            </div>

            {billingInfo.current_plan !== 'scale' && (
              <Button
                onClick={() => {
                  if (billingInfo.current_plan === 'free') handleUpgrade('pro');
                  else if (billingInfo.current_plan === 'pro') handleUpgrade('business');
                  else handleUpgrade('scale');
                }}
                disabled={!isOwner || isProcessing}
              >
                Upgrade Plan
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Plan Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(['free', 'pro', 'business'] as PlanTier[]).map((plan) => {
          const planInfo = PLAN_FEATURES[plan];
          const isCurrent = billingInfo.current_plan === plan;

          return (
            <Card key={plan} className={isCurrent ? 'ring-2 ring-primary' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between mb-2">
                  <CardTitle>{planInfo.name}</CardTitle>
                  {isCurrent && <Badge>Current</Badge>}
                </div>
                <div className="mb-4">
                  <span className="text-4xl font-bold">${planInfo.price}</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {planInfo.features.map((feature, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>

                {!isCurrent && (
                  <Button
                    className="w-full"
                    variant={plan === 'free' ? 'outline' : 'default'}
                    onClick={() => {
                      const planOrder: PlanTier[] = ['free', 'pro', 'business', 'scale'];
                      const currentIdx = planOrder.indexOf(billingInfo.current_plan);
                      const targetIdx = planOrder.indexOf(plan);
                      if (targetIdx < currentIdx) {
                        handleDowngradeClick(plan);
                      } else {
                        handleUpgrade(plan);
                      }
                    }}
                    disabled={!isOwner || isProcessing}
                  >
                    {(() => {
                      const planOrder: PlanTier[] = ['free', 'pro', 'business', 'scale'];
                      const currentIdx = planOrder.indexOf(billingInfo.current_plan);
                      const targetIdx = planOrder.indexOf(plan);
                      return targetIdx < currentIdx
                        ? `Downgrade to ${planInfo.name}`
                        : `Upgrade to ${planInfo.name}`;
                    })()}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Scale Tier Card */}
      {(() => {
        const scaleInfo = PLAN_FEATURES['scale'];
        const isCurrent = billingInfo.current_plan === 'scale';
        return (
          <Card className={`border-violet-500/40 bg-gradient-to-br from-violet-950/20 to-gray-900 ${isCurrent ? 'ring-2 ring-violet-500' : ''}`}>
            <CardHeader>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <CardTitle>{scaleInfo.name}</CardTitle>
                  <Badge className="bg-violet-600 text-white border-0 text-xs">Enterprise</Badge>
                </div>
                {isCurrent && <Badge>Current</Badge>}
              </div>
              <div className="mb-1">
                <span className="text-4xl font-bold">${scaleInfo.price}</span>
                <span className="text-muted-foreground">/month</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {scaleInfo.requests} requests &bull; {scaleInfo.seats} seats &bull; {scaleInfo.retention} retention
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                {scaleInfo.features.map((feature, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <Check className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{feature}</span>
                  </div>
                ))}
              </div>

              {!isCurrent && (
                <div className="pt-2">
                  <Button
                    className="w-full sm:w-auto bg-violet-600 hover:bg-violet-700 text-white border-0"
                    onClick={() => {
                      window.open('mailto:sales@preto.ai?subject=Scale%20Plan%20Inquiry', '_blank');
                    }}
                    disabled={!isOwner || isProcessing}
                  >
                    Contact Sales
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    Reach out to discuss volume pricing, custom contracts, and onboarding.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })()}

      {/* Payment Method */}
      {billingInfo.current_plan !== 'free' && (
        <Card>
          <CardHeader>
            <CardTitle>Payment Method</CardTitle>
            <CardDescription>Manage your billing information</CardDescription>
          </CardHeader>
          <CardContent>
            {billingInfo.payment_method ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="bg-muted p-3 rounded">
                    <span className="text-sm font-mono">
                      {billingInfo.payment_method.brand} •••• {billingInfo.payment_method.last4}
                    </span>
                  </div>
                </div>
                <Button variant="outline" onClick={openCustomerPortal} disabled={!isOwner || isProcessing}>
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Manage via Portal
                </Button>
              </div>
            ) : billingInfo.razorpay_customer_id ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="bg-muted p-3 rounded">
                    <span className="text-sm">Payments managed via Razorpay</span>
                  </div>
                  {billingInfo.subscription?.status && (
                    <Badge
                      variant={billingInfo.subscription.status === 'active' ? 'default' : billingInfo.subscription.status === 'halted' ? 'destructive' : 'secondary'}
                    >
                      {billingInfo.subscription.status}
                    </Badge>
                  )}
                </div>
                <Button
                  variant="outline"
                  onClick={openCustomerPortal}
                  disabled={!isOwner || isProcessing}
                  title="Coming soon"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Manage via Portal
                </Button>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No payment method on file</p>
                <Button variant="outline" className="mt-4" onClick={openCustomerPortal} disabled={!isOwner}>
                  Add Payment Method
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Invoices */}
      {billingInfo.current_plan !== 'free' && (
        <Card>
          <CardHeader>
            <CardTitle>Invoices</CardTitle>
            <CardDescription>Download your billing history</CardDescription>
          </CardHeader>
          <CardContent>
            {invoices.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Invoice</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell>{new Date(invoice.date).toLocaleDateString()}</TableCell>
                      <TableCell>${invoice.amount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={invoice.status === 'paid' ? 'default' : invoice.status === 'pending' ? 'secondary' : 'destructive'}>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(invoice.invoice_url, '_blank')}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          PDF
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No invoices yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Downgrade Confirmation Modal */}
      <Dialog open={showDowngradeModal} onOpenChange={setShowDowngradeModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Confirm Downgrade
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to downgrade to {selectedPlan && PLAN_FEATURES[selectedPlan].name}?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-2">This will:</p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              {selectedPlan === 'free' && (
                <>
                  <li>Reduce retention from {currentPlanInfo.retention} to 30 days (older data will be deleted)</li>
                  <li>Limit to 1 team member (you may need to remove members)</li>
                  <li>Disable Slack and Webhook alerts</li>
                </>
              )}
              {selectedPlan === 'pro' && billingInfo.current_plan === 'business' && (
                <>
                  <li>Reduce retention from 365 days to 90 days</li>
                  <li>Limit to 5 team members</li>
                  <li>Disable Webhook alerts and SSO</li>
                </>
              )}
              {selectedPlan === 'business' && billingInfo.current_plan === 'scale' && (
                <>
                  <li>Reduce retention from 2 years to 365 days</li>
                  <li>Reduce request limit from 10M to 1M/month</li>
                  <li>Disable auto-routing and hard budget enforcement</li>
                  <li>Disable chargeback reports (CSV + PDF)</li>
                </>
              )}
              {selectedPlan === 'pro' && billingInfo.current_plan === 'scale' && (
                <>
                  <li>Reduce retention from 2 years to 90 days</li>
                  <li>Reduce request limit from 10M to 100K/month</li>
                  <li>Limit to 5 team members</li>
                  <li>Disable SSO/SAML, auto-routing, and hard budget enforcement</li>
                </>
              )}
            </ul>
            <p className="text-sm text-muted-foreground mt-4">
              Takes effect at end of billing period {billingInfo.next_billing_date && `(${new Date(billingInfo.next_billing_date).toLocaleDateString()})`}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDowngradeModal(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button onClick={confirmDowngrade} disabled={isProcessing}>
              {isProcessing ? 'Processing...' : 'Confirm Downgrade'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
