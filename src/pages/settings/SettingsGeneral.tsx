import { useState, useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { AlertTriangle, Trash2, Info, Calendar, Clock, Monitor, Sun, Moon, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import type { Workspace } from '@/types';
import { updateWorkspace, deleteWorkspace, cancelWorkspaceDeletion } from '@/services/api';

interface WorkspaceSettings extends Workspace {
  slug?: string;
  date_format?: string;
  monthly_budget?: number;
  budget_alert_enabled?: boolean;
  deleted_at?: string | null;
  deletion_grace_until?: string | null;
}

interface SettingsGeneralProps {
  onDirtyChange?: (dirty: boolean) => void;
}

export default function SettingsGeneral({ onDirtyChange }: SettingsGeneralProps) {
  const { toast } = useToast();
  const { workspace: currentWorkspace, profile, refreshProfile } = useAuth();
  const ph = usePostHog();
  const { theme, setTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const [workspace, setWorkspace] = useState<WorkspaceSettings | null>(null);
  const [originalWorkspace, setOriginalWorkspace] = useState<WorkspaceSettings | null>(null);

  const isOwner = profile?.role === 'owner';
  const isDeletionScheduled = !!workspace?.deleted_at;

  useEffect(() => {
    if (currentWorkspace) {
      const ws: WorkspaceSettings = {
        ...currentWorkspace,
        slug: currentWorkspace.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        date_format: 'MM/DD/YYYY',
        monthly_budget: 1000,
        budget_alert_enabled: true,
        deleted_at: null,
        deletion_grace_until: null,
      };
      setWorkspace(ws);
      setOriginalWorkspace(ws);
    }
  }, [currentWorkspace]);

  const hasChanges =
    workspace &&
    originalWorkspace &&
    (workspace.name !== originalWorkspace.name ||
      workspace.timezone !== originalWorkspace.timezone ||
      workspace.currency !== originalWorkspace.currency ||
      workspace.date_format !== originalWorkspace.date_format ||
      workspace.weekly_report_enabled !== originalWorkspace.weekly_report_enabled ||
      workspace.weekly_report_email !== originalWorkspace.weekly_report_email);

  useEffect(() => {
    onDirtyChange?.(!!hasChanges);
  }, [hasChanges, onDirtyChange]);

  const copyWorkspaceId = () => {
    if (!workspace) return;
    navigator.clipboard.writeText(workspace.id);
    setCopiedId(true);
    toast({ title: 'Copied!', description: 'Workspace ID copied to clipboard' });
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSave = async () => {
    if (!workspace || !currentWorkspace) return;

    setSaving(true);
    try {
      await updateWorkspace(currentWorkspace.id, {
        name: workspace.name,
        timezone: workspace.timezone,
        currency: workspace.currency,
        weekly_report_enabled: workspace.weekly_report_enabled,
        weekly_report_email: workspace.weekly_report_email,
      });

      setOriginalWorkspace(workspace);
      await refreshProfile();
      ph?.capture(Events.WORKSPACE_SETTINGS_UPDATED);

      toast({
        title: 'Settings saved',
        description: 'Your workspace settings have been updated.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save settings',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!currentWorkspace) return;

    setDeleting(true);
    try {
      await deleteWorkspace(currentWorkspace.id);

      // Simulate 72-hour grace period scheduling
      const gracePeriodEnd = new Date();
      gracePeriodEnd.setHours(gracePeriodEnd.getHours() + 72);

      setWorkspace(prev => prev ? {
        ...prev,
        deleted_at: new Date().toISOString(),
        deletion_grace_until: gracePeriodEnd.toISOString(),
      } : null);

      toast({
        title: 'Workspace deletion scheduled',
        description: 'Your workspace will be permanently deleted in 72 hours. You can cancel anytime before then.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete workspace',
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleCancelDeletion = async () => {
    if (!currentWorkspace) return;

    setCancelling(true);
    try {
      await cancelWorkspaceDeletion(currentWorkspace.id);

      setWorkspace(prev => prev ? {
        ...prev,
        deleted_at: null,
        deletion_grace_until: null,
      } : null);

      toast({
        title: 'Deletion cancelled',
        description: 'Your workspace deletion has been cancelled.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to cancel deletion',
        variant: 'destructive',
      });
    } finally {
      setCancelling(false);
    }
  };

  const getDeletionTimeRemaining = () => {
    if (!workspace?.deletion_grace_until) return '';

    const now = new Date();
    const graceEnd = new Date(workspace.deletion_grace_until);
    const hoursRemaining = Math.max(0, Math.floor((graceEnd.getTime() - now.getTime()) / (1000 * 60 * 60)));

    if (hoursRemaining >= 48) {
      const days = Math.floor(hoursRemaining / 24);
      return `${days} day${days > 1 ? 's' : ''}`;
    }
    return `${hoursRemaining} hour${hoursRemaining !== 1 ? 's' : ''}`;
  };

  if (!workspace) {
    return (
      <div className="py-12">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Deletion Scheduled Warning */}
      {isDeletionScheduled && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <strong>Workspace deletion scheduled:</strong> This workspace will be permanently deleted in {getDeletionTimeRemaining()}.
              All data will be lost.
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancelDeletion}
              disabled={cancelling}
              className="ml-4 border-white hover:bg-white hover:text-destructive"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Deletion'}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Workspace Information */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Workspace Information</CardTitle>
          <CardDescription>Basic information about your workspace</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="workspace-name">Workspace Name</Label>
            <Input
              id="workspace-name"
              value={workspace.name}
              onChange={(e) => setWorkspace({ ...workspace, name: e.target.value })}
              placeholder="My Workspace"
            />
          </div>

          <div className="space-y-2">
            <Label>Workspace Slug</Label>
            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/50 border border-dashed border-border">
              <code className="text-sm text-muted-foreground">{workspace.slug || ''}</code>
            </div>
            <p className="text-xs text-muted-foreground">
              Auto-generated from workspace name. Contact support to change.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Created
              </Label>
              <div className="text-sm text-muted-foreground">
                {new Date(workspace.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Workspace ID</Label>
              <div className="flex items-center gap-2">
                <code className="text-sm font-mono text-muted-foreground bg-muted px-2 py-1 rounded border border-border">
                  {workspace.id}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={copyWorkspaceId}
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Regional Settings */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Regional Settings</CardTitle>
          <CardDescription>Timezone, currency, and date formatting preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Select
              value={workspace.timezone}
              onValueChange={(value) => setWorkspace({ ...workspace, timezone: value })}
            >
              <SelectTrigger id="timezone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="UTC">UTC (Coordinated Universal Time)</SelectItem>
                <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                <SelectItem value="Europe/London">London (GMT/BST)</SelectItem>
                <SelectItem value="Europe/Paris">Paris (CET/CEST)</SelectItem>
                <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                <SelectItem value="Asia/Singapore">Singapore (SGT)</SelectItem>
                <SelectItem value="Australia/Sydney">Sydney (AEDT/AEST)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Used for displaying timestamps and scheduling reports
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">Default Currency</Label>
            <Select
              value={workspace.currency}
              onValueChange={(value) => setWorkspace({ ...workspace, currency: value })}
            >
              <SelectTrigger id="currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD - US Dollar ($)</SelectItem>
                <SelectItem value="EUR">EUR - Euro (€)</SelectItem>
                <SelectItem value="GBP">GBP - British Pound (£)</SelectItem>
                <SelectItem value="JPY">JPY - Japanese Yen (¥)</SelectItem>
                <SelectItem value="AUD">AUD - Australian Dollar (A$)</SelectItem>
                <SelectItem value="CAD">CAD - Canadian Dollar (C$)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Used for displaying costs and billing information
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date-format">Date Format</Label>
            <Select
              value={workspace.date_format}
              onValueChange={(value) => setWorkspace({ ...workspace, date_format: value })}
            >
              <SelectTrigger id="date-format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (US)</SelectItem>
                <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (UK/EU)</SelectItem>
                <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (ISO)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Email Reports */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Email Reports</CardTitle>
          <CardDescription>Automated weekly summaries</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="space-y-0.5">
              <Label htmlFor="weekly-report">Weekly Email Report</Label>
              <p className="text-sm text-muted-foreground">
                Receive a weekly summary of your AI costs and usage
              </p>
            </div>
            <Switch
              id="weekly-report"
              checked={workspace.weekly_report_enabled}
              onCheckedChange={(checked) =>
                setWorkspace({ ...workspace, weekly_report_enabled: checked })
              }
            />
          </div>

          {workspace.weekly_report_enabled && (
            <div className="space-y-2">
              <Label htmlFor="report-email">Report Email</Label>
              <Input
                id="report-email"
                type="email"
                placeholder="team@example.com"
                value={workspace.weekly_report_email || ''}
                onChange={(e) =>
                  setWorkspace({ ...workspace, weekly_report_email: e.target.value })
                }
              />
              <p className="text-xs text-muted-foreground">
                Reports are sent every Monday at 9 AM in your workspace timezone
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose how Preto.ai looks to you.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {([
              { value: 'system', label: 'System', icon: Monitor },
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
            ] as const).map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                className={`flex items-center gap-2 rounded-lg border-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                  theme === value
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
          {theme === 'system' && (
            <p className="mt-2 text-xs text-muted-foreground">
              Follows your operating system preference.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Sticky Save Bar */}
      {hasChanges && (
        <div className="sticky bottom-0 z-10 -mx-6 px-6 py-3 bg-background/95 backdrop-blur border-t border-border flex items-center justify-between">
          <p className="text-sm text-muted-foreground">You have unsaved changes</p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setWorkspace(originalWorkspace ? { ...originalWorkspace } : null)}
            >
              Discard
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      )}

      {/* Danger Zone */}
      {isOwner && !isDeletionScheduled && (
        <div className="mt-12" />
      )}
      {isOwner && !isDeletionScheduled && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>Irreversible and destructive actions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Warning:</strong> Deleting your workspace will permanently remove all data including:
                  request logs, team members, API keys, recommendations, alerts, and all settings.
                  This action has a 72-hour grace period during which you can cancel.
                </AlertDescription>
              </Alert>

              <div className="flex items-center justify-between p-4 rounded-lg border border-destructive/50 bg-destructive/5">
                <div>
                  <p className="font-medium text-foreground">Delete Workspace</p>
                  <p className="text-sm text-muted-foreground">
                    Schedule permanent deletion with 72-hour grace period
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Workspace
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription className="space-y-2">
                        <p>
                          This will schedule your workspace <strong>{workspace.name}</strong> for deletion.
                        </p>
                        <p>
                          You will have <strong>72 hours</strong> to cancel this deletion. After that,
                          all data will be permanently deleted and cannot be recovered.
                        </p>
                        <p className="text-destructive font-medium">
                          This includes all request logs, team members, API keys, and settings.
                        </p>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDeleteWorkspace}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {deleting ? 'Scheduling...' : 'Yes, schedule deletion'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
