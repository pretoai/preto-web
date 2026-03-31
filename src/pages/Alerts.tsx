import { useState, useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import AppLayout from '@/components/layouts/AppLayout';
import { Events } from '@/lib/analytics/events';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Alert as AlertComponent, AlertDescription } from '@/components/ui/alert';
import { Bell, Plus, AlertCircle, CheckCircle, Trash2, Edit, Info, Crown, DollarSign, TrendingUp, BellRing, Clock, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import { useNavigate } from 'react-router-dom';
import type { Alert, AlertHistory, NotificationChannel, AlertType, AlertSeverity } from '@/types';
import {
  getAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
  getAlertHistory,
  acknowledgeAlert,
} from '@/services/api';

const ALERT_TYPES: { value: AlertType; label: string; description: string }[] = [
  { value: 'budget_threshold', label: 'Budget Threshold', description: 'Alert when spending exceeds a set amount' },
  { value: 'spend_spike', label: 'Spend Spike', description: 'Detect unusual spending patterns' },
  { value: 'daily_limit', label: 'Daily Limit', description: 'Alert when daily spend hits limit' },
  { value: 'error_rate', label: 'Error Rate', description: 'Monitor API error rates' },
  { value: 'new_savings', label: 'New Savings', description: 'New cost optimization found' },
  { value: 'predictive_budget', label: 'Predictive Budget', description: 'AI forecast warns before budget is exceeded' },
];

const ALERT_TEMPLATES = [
  { type: 'budget_threshold' as AlertType, name: 'Budget Alert', description: 'Get notified when your monthly spend exceeds a threshold', severity: 'warning' as AlertSeverity, threshold: '1000', icon: DollarSign, color: 'text-green-500', bg: 'bg-green-500/10', recommended: true },
  { type: 'spend_spike' as AlertType, name: 'Spend Spike', description: 'Detect unusual spending spikes that deviate from normal patterns', severity: 'critical' as AlertSeverity, threshold: '200', icon: TrendingUp, color: 'text-orange-500', bg: 'bg-orange-500/10', recommended: false },
  { type: 'error_rate' as AlertType, name: 'Error Rate', description: 'Monitor API error rates and get alerted when they increase', severity: 'warning' as AlertSeverity, threshold: '5', icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-500/10', recommended: false },
  { type: 'new_savings' as AlertType, name: 'Savings Found', description: 'Get notified when new cost optimization opportunities are discovered', severity: 'info' as AlertSeverity, threshold: '50', icon: Bell, color: 'text-blue-500', bg: 'bg-blue-500/10', recommended: false },
];

// Color-coded left border per alert type
const ALERT_TYPE_COLORS: Record<string, string> = {
  budget_threshold: 'border-l-green-500',
  spend_spike: 'border-l-orange-500',
  error_rate: 'border-l-red-500',
  daily_limit: 'border-l-yellow-500',
  new_savings: 'border-l-blue-500',
  predictive_budget: 'border-l-purple-500',
};

// Plan tier requirements for notification channels
const CHANNEL_TIERS: Record<'email' | 'slack' | 'webhook', string> = {
  email: 'free',
  slack: 'pro',
  webhook: 'business',
};

export default function Alerts() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const ph = usePostHog();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [history, setHistory] = useState<AlertHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [historyError, setHistoryError] = useState<Error | null>(null);

  // Pagination
  const [historyPage, setHistoryPage] = useState(0);
  const [historyTotal, setHistoryTotal] = useState(0);
  const historyLimit = 10;

  // Dialogs
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingAlert, setEditingAlert] = useState<Alert | null>(null);
  const [deletingAlert, setDeletingAlert] = useState<Alert | null>(null);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    type: AlertType;
    threshold: string;
    severity: AlertSeverity;
    notification_channels: NotificationChannel[];
  }>({
    name: '',
    type: 'budget_threshold',
    threshold: '',
    severity: 'warning',
    notification_channels: [{ type: 'email', value: profile?.email || '' }],
  });

  // Simulated user plan (in real app, this would come from workspace/profile)
  const userPlan = 'free'; // 'free' | 'pro' | 'business'

  // Templates collapsed/expanded state
  const [showTemplates, setShowTemplates] = useState(true);

  // Form validation state
  const [formTouched, setFormTouched] = useState<Record<string, boolean>>({});
  const formErrors = {
    name: formTouched.name && !formData.name.trim() ? 'Alert name is required' : '',
    threshold: formTouched.threshold && (!formData.threshold || Number(formData.threshold) <= 0) ? 'Enter a positive threshold value' : '',
  };

  // Alert preview text
  const getAlertPreview = () => {
    const typeLabel = ALERT_TYPES.find(t => t.value === formData.type)?.label || formData.type;
    const channels = formData.notification_channels.map(c => c.type).join(' and ');
    if (!formData.threshold) return null;
    return `This alert will notify you via ${channels} when ${typeLabel.toLowerCase()} exceeds $${Number(formData.threshold).toLocaleString()}.`;
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [historyPage]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAlerts();
      setAlerts(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      setHistoryLoading(true);
      setHistoryError(null);
      const data = await getAlertHistory({
        offset: historyPage * historyLimit,
        limit: historyLimit,
      });
      setHistory(data.items);
      setHistoryTotal(data.total);
    } catch (err) {
      setHistoryError(err as Error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleCreateAlert = async () => {
    if (!formData.name || !formData.threshold) {
      toast({
        title: 'Validation error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createAlert({
        name: formData.name,
        type: formData.type,
        threshold: parseFloat(formData.threshold),
        severity: formData.severity,
        status: 'active',
        notification_channels: formData.notification_channels,
      });

      ph?.capture(Events.ALERT_CREATED, { alert_type: formData.type, channels: formData.notification_channels.map(c => c.type) });
      await fetchAlerts();
      setShowCreateDialog(false);
      resetForm();

      toast({
        title: 'Alert rule created',
        description: 'Your new alert rule is now active.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create alert',
        variant: 'destructive',
      });
    }
  };

  const handleUpdateAlert = async () => {
    if (!editingAlert) return;

    try {
      await updateAlert(editingAlert.id, {
        name: formData.name,
        type: formData.type,
        threshold: parseFloat(formData.threshold),
        severity: formData.severity,
        notification_channels: formData.notification_channels,
      });

      ph?.capture(Events.ALERT_UPDATED, { alert_id: editingAlert.id });
      await fetchAlerts();
      setShowCreateDialog(false);
      setEditingAlert(null);
      resetForm();

      toast({
        title: 'Alert rule updated',
        description: 'Your alert rule has been updated.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update alert',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteAlert = async () => {
    if (!deletingAlert) return;

    try {
      await deleteAlert(deletingAlert.id);
      ph?.capture(Events.ALERT_DELETED, { alert_id: deletingAlert.id });
      await fetchAlerts();
      setShowDeleteDialog(false);
      setDeletingAlert(null);

      toast({
        title: 'Alert rule deleted',
        description: 'The alert rule has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete alert',
        variant: 'destructive',
      });
    }
  };

  const handleToggleStatus = async (alert: Alert) => {
    try {
      const newStatus = alert.status === 'active' ? 'inactive' : 'active';
      await updateAlert(alert.id, { status: newStatus });
      await fetchAlerts();

      toast({
        title: `Alert ${newStatus}`,
        description: `The alert rule is now ${newStatus}.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update alert status',
        variant: 'destructive',
      });
    }
  };

  const handleAcknowledge = async (eventId: string) => {
    try {
      await acknowledgeAlert(eventId);
      ph?.capture(Events.ALERT_ACKNOWLEDGED, { event_id: eventId });
      await fetchHistory();

      toast({
        title: 'Event acknowledged',
        description: 'The alert event has been acknowledged.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to acknowledge event',
        variant: 'destructive',
      });
    }
  };

  const handleEditAlert = (alert: Alert) => {
    setEditingAlert(alert);
    setFormData({
      name: alert.name,
      type: alert.type,
      threshold: String(alert.threshold || ''),
      severity: alert.severity,
      notification_channels: alert.notification_channels,
    });
    setShowCreateDialog(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'budget_threshold',
      threshold: '',
      severity: 'warning',
      notification_channels: [{ type: 'email', value: profile?.email || '' }],
    });
    setEditingAlert(null);
    setFormTouched({});
  };

  const handleAddChannel = (type: 'email' | 'slack' | 'webhook') => {
    // Check plan tier
    const requiredPlan = CHANNEL_TIERS[type];
    if (
      (requiredPlan === 'pro' && userPlan === 'free') ||
      (requiredPlan === 'business' && (userPlan === 'free' || userPlan === 'pro'))
    ) {
      const planName = requiredPlan === 'pro' ? 'Pro' : 'Business';
      toast({
        title: `${planName} plan required`,
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} notifications are available on the ${planName} plan.`,
        action: (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowCreateDialog(false);
              navigate('/settings/billing');
            }}
          >
            Upgrade
          </Button>
        ),
      });
      return;
    }

    const existingChannel = formData.notification_channels.find(c => c.type === type);
    if (existingChannel) {
      toast({
        title: 'Channel already added',
        description: `You already have a ${type} notification configured.`,
        variant: 'destructive',
      });
      return;
    }

    setFormData({
      ...formData,
      notification_channels: [
        ...formData.notification_channels,
        { type, value: type === 'email' ? profile?.email || '' : '' },
      ],
    });
  };

  const handleRemoveChannel = (index: number) => {
    setFormData({
      ...formData,
      notification_channels: formData.notification_channels.filter((_, i) => i !== index),
    });
  };

  const handleUpdateChannel = (index: number, value: string) => {
    setFormData({
      ...formData,
      notification_channels: formData.notification_channels.map((c, i) =>
        i === index ? { ...c, value } : c
      ),
    });
  };

  const getSeverityColor = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical':
        return 'destructive';
      case 'warning':
        return 'default';
      case 'info':
        return 'secondary';
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="p-6">
          <LoadingSpinner />
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="p-6">
          <ErrorMessage message={error.message} onRetry={fetchAlerts} />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Alerts</h1>
            <p className="text-muted-foreground mt-1">Monitor cost thresholds and anomalies</p>
          </div>
          <Button
            onClick={() => {
              resetForm();
              setShowCreateDialog(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Custom Alert Rule
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="rules" className="w-full">
          <TabsList className="inline-flex w-auto bg-muted">
            <TabsTrigger value="rules" className="data-[state=active]:bg-background">
              Alert Rules
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-background">
              History
            </TabsTrigger>
          </TabsList>

          {/* Rules Tab */}
          <TabsContent value="rules" className="space-y-6 mt-6">
            {/* Existing Rules */}
            {alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.map((alert: Alert) => {
                  const typeColor = ALERT_TYPE_COLORS[alert.type] || 'border-l-gray-400';
                  return (
                    <Card key={alert.id} className={`border-border border-l-4 ${typeColor}`}>
                      <CardContent className="pt-5 pb-5">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1.5">
                              <Badge variant={alert.status === 'active' ? 'default' : 'secondary'}>
                                {alert.status}
                              </Badge>
                              <Badge variant="outline">{alert.type.replace(/_/g, ' ')}</Badge>
                              <Badge variant={getSeverityColor(alert.severity)}>
                                {alert.severity}
                              </Badge>
                            </div>
                            <h3 className="text-lg font-semibold text-foreground mb-1">{alert.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              Threshold: ${alert.threshold} • Channels: {alert.notification_channels.map(c => c.type).join(', ')}
                            </p>
                            <p className="text-xs text-muted-foreground/60 mt-1">
                              {alert.triggered_at
                                ? `Last triggered ${new Date(alert.triggered_at).toLocaleDateString()}`
                                : 'Never triggered'}
                            </p>
                            {alert.triggered_at && !alert.acknowledged_at && (
                              <AlertComponent variant="destructive" className="mt-2">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                  Currently triggered since {new Date(alert.triggered_at).toLocaleString()}
                                </AlertDescription>
                              </AlertComponent>
                            )}
                          </div>
                          <div className="flex items-center space-x-1 ml-4">
                            <TooltipProvider delayDuration={0}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center gap-1.5 px-2">
                                    <span className="text-xs text-muted-foreground">{alert.status === 'active' ? 'Active' : 'Paused'}</span>
                                    <Switch
                                      checked={alert.status === 'active'}
                                      onCheckedChange={() => handleToggleStatus(alert)}
                                    />
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {alert.status === 'active' ? 'Pause this alert' : 'Activate this alert'}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider delayDuration={0}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEditAlert(alert)}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Edit rule</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider delayDuration={0}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground hover:text-destructive"
                                    onClick={() => {
                                      setDeletingAlert(alert);
                                      setShowDeleteDialog(true);
                                    }}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete rule</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              /* Empty state message */
              <div className="bg-muted/50 border border-border rounded-lg p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5 text-brand-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">No alert rules configured yet</p>
                  <p className="text-sm text-muted-foreground">Get started with a template below, or create a custom rule.</p>
                </div>
              </div>
            )}

            {/* Templates — always visible */}
            <div>
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-3"
              >
                {showTemplates ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                {alerts.length > 0 ? 'Add another alert from template' : 'Quick-start templates'}
              </button>
              {showTemplates && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ALERT_TEMPLATES.map((template) => {
                    // Check if an alert of this type already exists
                    const alreadyExists = alerts.some(a => a.type === template.type);
                    return (
                      <Card
                        key={template.type}
                        className={`border-border hover:border-brand-primary hover:shadow-md transition-all cursor-pointer relative ${template.recommended && !alreadyExists ? 'ring-1 ring-brand-primary/30' : ''} ${alreadyExists ? 'opacity-60' : ''}`}
                        onClick={() => {
                          setFormData({
                            name: alreadyExists ? `${template.name} #${alerts.filter(a => a.type === template.type).length + 1}` : template.name,
                            type: template.type,
                            threshold: template.threshold,
                            severity: template.severity,
                            notification_channels: [{ type: 'email', value: profile?.email || '' }],
                          });
                          setShowCreateDialog(true);
                        }}
                      >
                        {template.recommended && !alreadyExists && (
                          <div className="absolute -top-2.5 right-4">
                            <Badge className="bg-brand-primary text-white text-xs">Most Popular</Badge>
                          </div>
                        )}
                        {alreadyExists && (
                          <div className="absolute -top-2.5 right-4">
                            <Badge variant="outline" className="bg-background text-xs">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Already configured
                            </Badge>
                          </div>
                        )}
                        <CardContent className="pt-6">
                          <div className="flex items-start gap-3">
                            <div className={`w-10 h-10 rounded-full ${template.bg} flex items-center justify-center flex-shrink-0`}>
                              <template.icon className={`w-5 h-5 ${template.color}`} />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground">{template.name}</h4>
                              <p className="text-sm text-muted-foreground mt-1">{template.description}</p>
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary mt-2">
                                {alreadyExists ? 'Add Another' : 'Use Template'} <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-4 mt-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Alert History</CardTitle>
                <CardDescription>Past alert triggers and acknowledgments</CardDescription>
              </CardHeader>
              <CardContent>
                {historyLoading ? (
                  <div className="py-12">
                    <LoadingSpinner />
                  </div>
                ) : historyError ? (
                  <ErrorMessage message={historyError.message} onRetry={fetchHistory} />
                ) : history.length > 0 ? (
                  <div className="space-y-3">
                    {history.map((event) => (
                      <div
                        key={event.id}
                        className="flex items-center justify-between p-4 rounded-lg border border-border"
                      >
                        <div className="flex items-center space-x-4 flex-1">
                          <Badge variant={getSeverityColor(event.severity)}>
                            {event.severity}
                          </Badge>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-foreground">{event.message}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(event.triggered_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        {event.acknowledged ? (
                          <Badge variant="outline" className="text-xs">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Acknowledged
                          </Badge>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAcknowledge(event.id)}
                          >
                            Acknowledge
                          </Button>
                        )}
                      </div>
                    ))}

                    {/* Pagination */}
                    {historyTotal > historyLimit && (
                      <div className="flex items-center justify-between pt-4">
                        <p className="text-sm text-muted-foreground">
                          Showing {historyPage * historyLimit + 1} to{' '}
                          {Math.min((historyPage + 1) * historyLimit, historyTotal)} of {historyTotal} events
                        </p>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={historyPage === 0}
                            onClick={() => setHistoryPage(historyPage - 1)}
                          >
                            Previous
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={(historyPage + 1) * historyLimit >= historyTotal}
                            onClick={() => setHistoryPage(historyPage + 1)}
                          >
                            Next
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 space-y-3">
                    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto">
                      <Clock className="w-7 h-7 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">No alert history yet</p>
                      <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                        Alert triggers will appear here once your rules detect cost anomalies or threshold breaches.
                      </p>
                    </div>
                    {alerts.length === 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          resetForm();
                          setShowCreateDialog(true);
                        }}
                        className="mt-2"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Create your first alert rule
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Create/Edit Alert Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={(open) => {
          setShowCreateDialog(open);
          if (!open) {
            resetForm();
          }
        }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingAlert ? 'Edit Alert Rule' : 'Create Alert Rule'}</DialogTitle>
              <DialogDescription>
                Configure alert conditions, thresholds, and notification channels
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="alert-name">Alert Name *</Label>
                <Input
                  id="alert-name"
                  placeholder="e.g., Monthly Budget Alert"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  onBlur={() => setFormTouched({ ...formTouched, name: true })}
                  className={formErrors.name ? 'border-destructive' : ''}
                />
                {formErrors.name && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {formErrors.name}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="alert-type">Alert Type *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => setFormData({ ...formData, type: v as AlertType })}
                >
                  <SelectTrigger id="alert-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALERT_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {ALERT_TYPES.find(t => t.value === formData.type)?.description}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="threshold">Threshold Value * ($)</Label>
                <Input
                  id="threshold"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="1000"
                  value={formData.threshold}
                  onChange={(e) => setFormData({ ...formData, threshold: e.target.value })}
                  onBlur={() => setFormTouched({ ...formTouched, threshold: true })}
                  className={formErrors.threshold ? 'border-destructive' : ''}
                />
                {formErrors.threshold ? (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {formErrors.threshold}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {formData.type === 'error_rate'
                      ? 'Error rate percentage threshold (e.g., 5 for 5%)'
                      : 'Dollar amount that triggers this alert'}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="severity">Severity *</Label>
                <Select
                  value={formData.severity}
                  onValueChange={(v) => setFormData({ ...formData, severity: v as AlertSeverity })}
                >
                  <SelectTrigger id="severity">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Notification Channels *</Label>
                <div className="space-y-2">
                  {formData.notification_channels.map((channel, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Badge variant="outline" className="capitalize">
                        {channel.type}
                        {CHANNEL_TIERS[channel.type] !== 'free' && (
                          <Crown className="w-3 h-3 ml-1" />
                        )}
                      </Badge>
                      <Input
                        placeholder={
                          channel.type === 'email'
                            ? 'email@example.com'
                            : channel.type === 'slack'
                            ? 'Slack webhook URL'
                            : 'Webhook URL'
                        }
                        value={channel.value}
                        onChange={(e) => handleUpdateChannel(index, e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveChannel(index)}
                        disabled={formData.notification_channels.length === 1}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddChannel('email')}
                  >
                    + Email
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddChannel('slack')}
                  >
                    + Slack {CHANNEL_TIERS.slack !== 'free' && <Crown className="w-3 h-3 ml-1" />}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddChannel('webhook')}
                  >
                    + Webhook {CHANNEL_TIERS.webhook !== 'free' && <Crown className="w-3 h-3 ml-1" />}
                  </Button>
                </div>

                <AlertComponent>
                  <Info className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    Email is free • Slack requires Pro+ • Webhook requires Business plan
                  </AlertDescription>
                </AlertComponent>
              </div>
            </div>
            {/* Alert Preview */}
            {getAlertPreview() && formData.name && (
              <div className="bg-brand-primary/5 border border-brand-primary/20 rounded-lg p-3 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-brand-primary mt-0.5 shrink-0" />
                <p className="text-sm text-foreground">
                  {getAlertPreview()}
                </p>
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowCreateDialog(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={editingAlert ? handleUpdateAlert : handleCreateAlert}
                disabled={!formData.name.trim() || !formData.threshold || Number(formData.threshold) <= 0}
              >
                {editingAlert ? 'Update' : 'Create'} Alert Rule
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Alert Rule?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the alert rule "{deletingAlert?.name}". This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeletingAlert(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteAlert} className="bg-destructive">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
