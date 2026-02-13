import { useState } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Plus, AlertCircle, CheckCircle, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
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

type AlertSeverity = 'critical' | 'warning' | 'info';

interface Alert {
  id: string;
  name: string;
  type: string;
  severity: AlertSeverity;
  triggered_at: string;
  acknowledged_at: string | null;
  current_value: number;
  threshold_value: number;
  message: string;
}

interface AlertRule {
  id: string;
  name: string;
  type: string;
  severity: AlertSeverity;
  threshold_value: number;
  enabled: boolean;
  triggered_at: string | null;
  acknowledged_at: string | null;
  current_value: number;
  message: string;
}

// Hardcoded mock data
const mockAlerts: Alert[] = [
  {
    id: '1',
    name: 'Monthly Budget Alert',
    type: 'budget_threshold',
    severity: 'critical',
    triggered_at: '2026-02-05T10:30:00Z',
    acknowledged_at: null,
    current_value: 1247.83,
    threshold_value: 1200.00,
    message: 'Monthly spend has exceeded $1,200 threshold',
  },
  {
    id: '2',
    name: 'Error Rate Alert',
    type: 'error_rate',
    severity: 'warning',
    triggered_at: '2026-02-05T08:15:00Z',
    acknowledged_at: null,
    current_value: 3.2,
    threshold_value: 3.0,
    message: 'Error rate is above 3% threshold',
  },
];

const mockAlertRules: AlertRule[] = [
  {
    id: '1',
    name: 'Monthly Budget Alert',
    type: 'budget_threshold',
    severity: 'critical',
    threshold_value: 1200.00,
    enabled: true,
    triggered_at: '2026-02-05T10:30:00Z',
    acknowledged_at: null,
    current_value: 1247.83,
    message: '',
  },
  {
    id: '2',
    name: 'Error Rate Alert',
    type: 'error_rate',
    severity: 'warning',
    threshold_value: 3.0,
    enabled: true,
    triggered_at: '2026-02-05T08:15:00Z',
    acknowledged_at: null,
    current_value: 3.2,
    message: '',
  },
  {
    id: '3',
    name: 'Daily Spend Limit',
    type: 'daily_limit',
    severity: 'warning',
    threshold_value: 100.00,
    enabled: true,
    triggered_at: null,
    acknowledged_at: null,
    current_value: 0,
    message: '',
  },
];

const mockHistory = [
  {
    id: '1',
    alert_id: '1',
    alert_name: 'Monthly Budget Alert',
    type: 'budget_threshold',
    severity: 'critical' as AlertSeverity,
    triggered_at: '2026-02-05T10:30:00Z',
    acknowledged_at: '2026-02-05T11:00:00Z',
    message: 'Monthly spend exceeded $1,200',
  },
  {
    id: '2',
    alert_id: '2',
    alert_name: 'Spend Spike Detected',
    type: 'spend_spike',
    severity: 'warning' as AlertSeverity,
    triggered_at: '2026-02-03T14:20:00Z',
    acknowledged_at: '2026-02-03T15:00:00Z',
    message: 'Unusual spending pattern detected',
  },
  {
    id: '3',
    alert_id: '3',
    alert_name: 'New Savings Opportunity',
    type: 'new_savings',
    severity: 'info' as const,
    triggered_at: '2026-02-01T09:00:00Z',
    acknowledged_at: '2026-02-01T09:30:00Z',
    message: 'New optimization recommendation available',
  },
];

export default function Alerts() {
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<Alert[]>(mockAlerts);
  const [history] = useState(mockHistory);
  const [alertRules, setAlertRules] = useState<AlertRule[]>(mockAlertRules);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [showAlertDetail, setShowAlertDetail] = useState(false);
  const [showCreateRule, setShowCreateRule] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [ruleToDelete, setRuleToDelete] = useState<string | null>(null);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [newRule, setNewRule] = useState<{
    name: string;
    type: string;
    threshold: string;
    severity: AlertSeverity;
  }>({
    name: '',
    type: 'budget_threshold',
    threshold: '',
    severity: 'warning',
  });
  
  const activeAlerts = alerts.filter(a => a.triggered_at && !a.acknowledged_at);

  const handleAcknowledge = (alertId: string) => {
    setAlerts(alerts.map(a => 
      a.id === alertId ? { ...a, acknowledged_at: new Date().toISOString() } : a
    ));
    toast({
      title: 'Alert acknowledged',
      description: 'The alert has been marked as acknowledged.',
    });
  };

  const handleViewDetails = (alert: Alert) => {
    setSelectedAlert(alert);
    setShowAlertDetail(true);
  };

  const handleCreateRule = () => {
    if (!newRule.name || !newRule.threshold) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    const rule = {
      id: String(alertRules.length + 1),
      name: newRule.name,
      type: newRule.type,
      severity: newRule.severity,
      threshold_value: parseFloat(newRule.threshold),
      enabled: true,
      triggered_at: null,
      acknowledged_at: null,
      current_value: 0,
      message: '',
    };

    setAlertRules([...alertRules, rule]);
    setNewRule({ name: '', type: 'budget_threshold', threshold: '', severity: 'warning' });
    setShowCreateRule(false);
    toast({
      title: 'Alert rule created',
      description: 'Your new alert rule is now active.',
    });
  };

  const handleEditRule = (rule: AlertRule) => {
    setEditingRule(rule);
    setNewRule({
      name: rule.name,
      type: rule.type,
      threshold: String(rule.threshold_value),
      severity: rule.severity,
    });
    setShowCreateRule(true);
  };

  const handleUpdateRule = () => {
    if (!editingRule) return;

    setAlertRules(alertRules.map(r =>
      r.id === editingRule.id
        ? {
            ...r,
            name: newRule.name,
            type: newRule.type,
            threshold_value: parseFloat(newRule.threshold),
            severity: newRule.severity,
          }
        : r
    ));

    setEditingRule(null);
    setNewRule({ name: '', type: 'budget_threshold', threshold: '', severity: 'warning' });
    setShowCreateRule(false);
    toast({
      title: 'Alert rule updated',
      description: 'Your alert rule has been updated.',
    });
  };

  const handleDeleteRule = (ruleId: string) => {
    setRuleToDelete(ruleId);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteRule = () => {
    if (!ruleToDelete) return;

    setAlertRules(alertRules.filter(r => r.id !== ruleToDelete));
    setRuleToDelete(null);
    setShowDeleteConfirm(false);
    toast({
      title: 'Alert rule deleted',
      description: 'The alert rule has been removed.',
    });
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Alerts</h1>
            <p className="text-gray-600 mt-1">Monitor and manage cost alerts</p>
          </div>
          <Button 
            className="bg-brand-primary hover:bg-brand-primary-hover text-white"
            onClick={() => {
              setEditingRule(null);
              setNewRule({ name: '', type: 'budget_threshold', threshold: '', severity: 'warning' });
              setShowCreateRule(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Alert Rule
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="inline-flex w-auto bg-gray-100">
            <TabsTrigger value="active" className="data-[state=active]:bg-white">
              Active Alerts
              {activeAlerts.length > 0 && (
                <Badge variant="destructive" className="ml-2 bg-danger text-white">
                  {activeAlerts.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="rules" className="data-[state=active]:bg-white">Alert Rules</TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-white">History</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4 mt-6">
            {activeAlerts.length > 0 ? (
              activeAlerts.map((alert) => (
                <Card key={alert.id} className="border-danger bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 rounded-full bg-danger/10 flex items-center justify-center">
                          <AlertCircle className="w-6 h-6 text-danger" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant="destructive" className="bg-danger text-white">{alert.severity}</Badge>
                            <span className="text-sm text-gray-500">
                              {new Date(alert.triggered_at!).toLocaleString()}
                            </span>
                          </div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-1">{alert.name}</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            Your spending has exceeded the configured threshold
                          </p>
                          <div className="flex items-center space-x-4 text-sm">
                            <div>
                              <span className="text-gray-500">Current: </span>
                              <span className="font-semibold text-gray-900">${alert.current_value}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Threshold: </span>
                              <span className="font-semibold text-gray-900">${alert.threshold_value}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Projected: </span>
                              <span className="font-semibold text-danger">$1,500</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col space-y-2">
                        <Button size="sm" onClick={() => handleViewDetails(alert)}>View Details</Button>
                        <Button size="sm" variant="outline" onClick={() => handleAcknowledge(alert.id)}>Acknowledge</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="border-success bg-white">
                <CardContent className="py-12">
                  <div className="text-center">
                    <CheckCircle className="w-16 h-16 mx-auto mb-4 text-success" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No active alerts — You're all good!</h3>
                    <p className="text-gray-600">All systems operating normally</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="rules" className="space-y-4">
            {alertRules.length > 0 ? (
              alertRules.map((alert) => (
                <Card key={alert.id} className="border-gray-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge variant={alert.enabled ? 'default' : 'secondary'}>
                            {alert.enabled ? 'Active' : 'Inactive'}
                          </Badge>
                          <Badge variant="outline">{alert.type.replace('_', ' ')}</Badge>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">{alert.name}</h3>
                        <p className="text-sm text-gray-600 mb-2">
                          Threshold: ${alert.threshold_value} • Severity: {alert.severity}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" variant="outline" onClick={() => handleEditRule(alert)}>Edit</Button>
                        <Button size="sm" variant="outline" onClick={() => handleDeleteRule(alert.id)}>Delete</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="border-gray-200 bg-white">
                <CardContent className="py-12">
                  <div className="text-center">
                    <Bell className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Alert Rules</h3>
                    <p className="text-gray-600 mb-4">
                      Create your first alert to monitor spending
                    </p>
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Alert Rule
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            {history.length > 0 ? (
              <Card className="border-gray-200 bg-white">
                <CardHeader>
                  <CardTitle>Alert History</CardTitle>
                  <CardDescription>Past alert triggers and acknowledgments</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-border"
                      >
                        <div className="flex items-center space-x-3">
                          <Badge
                            variant={
                              item.severity === 'critical'
                                ? 'destructive'
                                : item.severity === 'warning'
                                ? 'default'
                                : 'secondary'
                            }
                          >
                            {item.severity}
                          </Badge>
                          <div>
                            <p className="text-sm font-medium">{item.message}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(item.triggered_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        {item.acknowledged_at && (
                          <Badge variant="outline" className="text-xs">
                            Acknowledged
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-border">
                <CardContent className="py-12">
                  <div className="text-center">
                    <p className="text-muted-foreground">No alert history</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Alert Detail Dialog */}
        <Dialog open={showAlertDetail} onOpenChange={setShowAlertDetail}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Alert Details</DialogTitle>
            </DialogHeader>
            {selectedAlert && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Alert Name</Label>
                  <p className="text-gray-900">{selectedAlert.name}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Type</Label>
                  <p className="text-gray-900">{selectedAlert.type.replace('_', ' ')}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Severity</Label>
                  <Badge variant={selectedAlert.severity === 'critical' ? 'destructive' : 'default'}>
                    {selectedAlert.severity}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Message</Label>
                  <p className="text-gray-900">{selectedAlert.message}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Current Value</Label>
                    <p className="text-gray-900 font-semibold">${selectedAlert.current_value.toFixed(2)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Threshold</Label>
                    <p className="text-gray-900">${selectedAlert.threshold_value.toFixed(2)}</p>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Triggered At</Label>
                  <p className="text-gray-900">{new Date(selectedAlert.triggered_at).toLocaleString()}</p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAlertDetail(false)}>Close</Button>
              {selectedAlert && !selectedAlert.acknowledged_at && (
                <Button onClick={() => {
                  handleAcknowledge(selectedAlert.id);
                  setShowAlertDetail(false);
                }}>
                  Acknowledge
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create/Edit Alert Rule Dialog */}
        <Dialog open={showCreateRule} onOpenChange={setShowCreateRule}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingRule ? 'Edit Alert Rule' : 'Create Alert Rule'}</DialogTitle>
              <DialogDescription>
                Configure alert conditions and thresholds
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="alertName">Alert Name</Label>
                <Input
                  id="alertName"
                  placeholder="e.g., Monthly Budget Alert"
                  value={newRule.name}
                  onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="alertType">Alert Type</Label>
                <Select
                  value={newRule.type}
                  onValueChange={(v) => setNewRule({ ...newRule, type: v })}
                >
                  <SelectTrigger id="alertType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="budget_threshold">Budget Threshold</SelectItem>
                    <SelectItem value="spend_spike">Spend Spike</SelectItem>
                    <SelectItem value="daily_limit">Daily Limit</SelectItem>
                    <SelectItem value="error_rate">Error Rate</SelectItem>
                    <SelectItem value="new_savings">New Savings Found</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="threshold">Threshold Value ($)</Label>
                <Input
                  id="threshold"
                  type="number"
                  placeholder="1000"
                  value={newRule.threshold}
                  onChange={(e) => setNewRule({ ...newRule, threshold: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="severity">Severity</Label>
                <Select
                  value={newRule.severity}
                  onValueChange={(v) => setNewRule({ ...newRule, severity: v as 'critical' | 'warning' | 'info' })}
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
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setShowCreateRule(false);
                setEditingRule(null);
                setNewRule({ name: '', type: 'budget_threshold', threshold: '', severity: 'warning' });
              }}>
                Cancel
              </Button>
              <Button onClick={editingRule ? handleUpdateRule : handleCreateRule}>
                {editingRule ? 'Update' : 'Create'} Alert Rule
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Alert Rule?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the alert rule.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setRuleToDelete(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDeleteRule}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
