import { useState, useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Download, Trash2, Loader2, AlertTriangle, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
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
import { getPrivacySettings, updatePrivacySettings, requestDataExport } from '@/services/api';

const EXPORT_COOLDOWN_MS = 60 * 60 * 1000; // 60 minutes

export default function SettingsPrivacy() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const ph = usePostHog();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const [logPrompts, setLogPrompts] = useState(true);
  const [logCompletions, setLogCompletions] = useState(true);
  const [initialLogPrompts, setInitialLogPrompts] = useState(true);
  const [initialLogCompletions, setInitialLogCompletions] = useState(true);
  const [saving, setSaving] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [lastExportTime, setLastExportTime] = useState<number | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);

  const isOwner = profile?.role === 'owner';

  // Track if settings have changed
  const hasChanges = logPrompts !== initialLogPrompts || logCompletions !== initialLogCompletions;

  // Check if any logging is being disabled
  const isDisablingLogging =
    (initialLogPrompts && !logPrompts) ||
    (initialLogCompletions && !logCompletions);

  useEffect(() => {
    fetchPrivacySettings();

    // Load last export time from localStorage
    const savedExportTime = localStorage.getItem('last_data_export_time');
    if (savedExportTime) {
      setLastExportTime(Number(savedExportTime));
    }
  }, []);

  // Update cooldown timer
  useEffect(() => {
    if (!lastExportTime) return;

    const updateCooldown = () => {
      const elapsed = Date.now() - lastExportTime;
      const remaining = Math.max(0, EXPORT_COOLDOWN_MS - elapsed);
      setCooldownRemaining(remaining);
    };

    updateCooldown();
    const interval = setInterval(updateCooldown, 1000);

    return () => clearInterval(interval);
  }, [lastExportTime]);

  const fetchPrivacySettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPrivacySettings();
      setLogPrompts(data.log_prompts);
      setLogCompletions(data.log_completions);
      setInitialLogPrompts(data.log_prompts);
      setInitialLogCompletions(data.log_completions);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updatePrivacySettings({
        log_prompts: logPrompts,
        log_completions: logCompletions,
      });

      setInitialLogPrompts(logPrompts);
      setInitialLogCompletions(logCompletions);
      ph?.capture(Events.PRIVACY_SETTINGS_UPDATED, { log_prompts: logPrompts, log_completions: logCompletions });

      toast({
        title: 'Settings saved',
        description: 'Your privacy settings have been updated.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update settings',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    if (cooldownRemaining > 0) {
      const minutesRemaining = Math.ceil(cooldownRemaining / 60000);
      toast({
        title: 'Please wait',
        description: `You can request another export in ${minutesRemaining} minute${minutesRemaining > 1 ? 's' : ''}.`,
        variant: 'destructive',
      });
      return;
    }

    setExporting(true);
    try {
      await requestDataExport();
      ph?.capture(Events.DATA_EXPORT_REQUESTED);

      const now = Date.now();
      setLastExportTime(now);
      localStorage.setItem('last_data_export_time', String(now));

      toast({
        title: 'Export requested',
        description: 'Your data export has been queued. You will receive an email with a download link when ready.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to request data export',
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteWorkspace = () => {
    toast({
      title: 'Not implemented',
      description: 'Workspace deletion will be implemented in General Settings.',
      variant: 'destructive',
    });
  };

  const formatCooldownTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="py-12">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error.message} onRetry={fetchPrivacySettings} />;
  }

  return (
    <div className="space-y-6">
      {/* Retroactive Deletion Warning */}
      {isDisablingLogging && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Warning:</strong> Disabling logging will only affect new requests. Existing logged data will remain in the database according to your plan's retention period. To delete all existing data, use the Data Export section below to download your data first, then contact support for retroactive deletion.
          </AlertDescription>
        </Alert>
      )}

      {/* Prompt & Completion Logging */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Request Logging</CardTitle>
          <CardDescription>Control what data we store from your API requests</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Prompt Logging Toggle */}
          <div className="flex items-start justify-between pb-4 border-b border-border">
            <div className="space-y-1 flex-1 max-w-2xl">
              <Label htmlFor="prompt-logging" className="text-base text-foreground">
                Store Prompts
              </Label>
              <p className="text-sm text-muted-foreground">
                Store the full text of prompts sent to AI models. Disable to store only metadata (tokens, cost, model).
              </p>
            </div>
            <Switch
              id="prompt-logging"
              checked={logPrompts}
              onCheckedChange={setLogPrompts}
              className="ml-4"
            />
          </div>

          {/* Completion Logging Toggle */}
          <div className="flex items-start justify-between pb-4 border-b border-border">
            <div className="space-y-1 flex-1 max-w-2xl">
              <Label htmlFor="completion-logging" className="text-base text-foreground">
                Store Completions
              </Label>
              <p className="text-sm text-muted-foreground">
                Store the full text of AI model responses. Disable to store only metadata (tokens, cost, model).
              </p>
            </div>
            <Switch
              id="completion-logging"
              checked={logCompletions}
              onCheckedChange={setLogCompletions}
              className="ml-4"
            />
          </div>

          {/* Current State Display */}
          <div className="space-y-2">
            <div className={`p-4 rounded-lg border transition-colors ${
              logPrompts && logCompletions
                ? 'bg-success/10 border-success'
                : logPrompts || logCompletions
                ? 'bg-warning/10 border-warning'
                : 'bg-muted border-border'
            }`}>
              <div className="flex items-start space-x-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  logPrompts && logCompletions
                    ? 'bg-success'
                    : logPrompts || logCompletions
                    ? 'bg-warning'
                    : 'bg-muted-foreground'
                }`}>
                  <span className="text-white text-xs font-bold">
                    {logPrompts && logCompletions ? '✓' : logPrompts || logCompletions ? '!' : '○'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {logPrompts && logCompletions
                      ? 'Full Logging Enabled'
                      : logPrompts
                      ? 'Prompts Only'
                      : logCompletions
                      ? 'Completions Only'
                      : 'Metadata Only'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {logPrompts && logCompletions
                      ? 'Storing prompts, completions, tokens, costs, and metadata'
                      : logPrompts
                      ? 'Storing prompts and metadata. Completions not stored.'
                      : logCompletions
                      ? 'Storing completions and metadata. Prompts not stored.'
                      : 'Only storing tokens, costs, model names, and timestamps'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy Guarantee */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Privacy Guarantee:</strong> Your prompts and completions are never shared with third parties or used to train AI models. All data is encrypted at rest (AES-256) and in transit (TLS 1.3).
            </AlertDescription>
          </Alert>

          <Button onClick={handleSave} disabled={!hasChanges || saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardContent>
      </Card>

      {/* Data Retention */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Data Retention</CardTitle>
          <CardDescription>How long we keep your data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg border border-border">
              <div>
                <p className="font-medium text-foreground">Current Plan Retention</p>
                <p className="text-sm text-muted-foreground">
                  Free Plan: 30 days • Pro: 90 days • Business: 365 days
                </p>
              </div>
              <Button variant="outline" onClick={() => window.location.href = '/settings/billing'}>
                Upgrade Plan
              </Button>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Data older than your plan's retention period is automatically deleted. Upgrade to Pro or Business for longer retention.
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
      </Card>

      {/* Data Export (GDPR Compliance) */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Data Export</CardTitle>
          <CardDescription>GDPR-compliant data portability</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Request a complete export of all your workspace data including request logs, recommendations,
              alerts, team members, and settings. You will receive an email with a download link when the
              export is ready (typically within 15 minutes).
            </p>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Export format: JSON archive • Includes all data from the past {profile?.role === 'owner' ? '365' : '30'} days •
                Rate limited to one export per 60 minutes
              </AlertDescription>
            </Alert>

            {cooldownRemaining > 0 && (
              <Alert variant="destructive">
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  Next export available in {formatCooldownTime(cooldownRemaining)}
                </AlertDescription>
              </Alert>
            )}

            <Button
              variant="outline"
              onClick={handleExportData}
              disabled={exporting || cooldownRemaining > 0}
            >
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Requesting export...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Request Data Export
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground">
              This feature complies with GDPR Article 20 (Right to Data Portability).
              For retroactive data deletion requests, please contact support after exporting your data.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      {isOwner && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>Irreversible actions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Workspace deletion is available in the General Settings page. Only owners can delete workspaces.
                </AlertDescription>
              </Alert>

              <Button
                variant="outline"
                onClick={() => window.location.href = '/settings/general'}
              >
                Go to General Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
