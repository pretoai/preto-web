import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, CheckCircle2, Circle, Copy, Check, AlertTriangle, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useDeveloperProfile } from '@/hooks/useDeveloper';
import { toast as sonnerToast } from 'sonner';

export default function SettingsDeveloper() {
  const { data: profile, loading, error, refetch, update, updateTool } = useDeveloperProfile();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [copiedStatus, setCopiedStatus] = useState(false);

  // Local state for plan config edits
  const [planEdits, setPlanEdits] = useState<Record<string, { plan_type: string; billing_mode: string }>>({});

  if (loading) return <Skeleton className="h-60 w-full" />;
  if (error || !profile) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-500">
        <AlertCircle className="h-4 w-4 shrink-0" />
        Failed to load developer settings.
        <button onClick={refetch} className="underline cursor-pointer hover:text-red-600">Retry</button>
      </div>
    );
  }

  const heartbeat = profile.last_daemon_heartbeat_at ? new Date(profile.last_daemon_heartbeat_at) : null;
  const diffMins = heartbeat ? (Date.now() - heartbeat.getTime()) / (1000 * 60) : null;
  const isConnected = diffMins !== null && diffMins < 30;

  async function handleCopyStatus() {
    try {
      await navigator.clipboard.writeText('preto status');
      setCopiedStatus(true);
      sonnerToast.success('Copied to clipboard!');
      setTimeout(() => setCopiedStatus(false), 2000);
    } catch {
      sonnerToast.error('Failed to copy. Please try again.');
    }
  }

  async function handleSavePlanConfig() {
    setSaving(true);
    try {
      for (const [toolName, config] of Object.entries(planEdits)) {
        await updateTool({
          tool_name: toolName,
          plan_type: config.plan_type,
          billing_mode: config.billing_mode,
        });
      }
      setPlanEdits({});
      toast({ title: 'Saved', description: 'Plan configuration updated.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to save plan configuration.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePromptLogging(enabled: boolean) {
    try {
      await update({ privacy_send_prompts: enabled });
    } catch {
      toast({ title: 'Error', description: 'Failed to update prompt logging.', variant: 'destructive' });
    }
  }

  async function handleDigestChange(value: string) {
    try {
      if (value === 'off') {
        await update({ digest_enabled: false });
      } else if (value === 'daily') {
        await update({ digest_enabled: true, digest_day_of_week: -1 });
      } else {
        await update({ digest_enabled: true, digest_day_of_week: 1 }); // Monday
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update digest settings.', variant: 'destructive' });
    }
  }

  async function handleModeChange(mode: string) {
    try {
      await update({ onboarding_mode: mode });
      sessionStorage.setItem('onboarding_mode', mode);
    } catch {
      toast({ title: 'Error', description: 'Failed to update mode.', variant: 'destructive' });
    }
  }

  const digestValue = !profile.digest_enabled
    ? 'off'
    : profile.digest_day_of_week === -1
    ? 'daily'
    : 'weekly';

  return (
    <div className="space-y-6">
      {/* 1. Daemon Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daemon Status</CardTitle>
          <CardDescription>Status of the preto daemon on your machine.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 text-sm">
            {isConnected ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                <span className="text-green-700 dark:text-green-400">Connected</span>
                {heartbeat && (
                  <span className="text-muted-foreground text-xs">
                    · last seen {formatDistanceToNow(heartbeat)} ago
                  </span>
                )}
              </>
            ) : heartbeat ? (
              <>
                <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                <span className="text-red-600 dark:text-red-400">Disconnected</span>
                <span className="text-muted-foreground text-xs">
                  · last seen {formatDistanceToNow(heartbeat)} ago
                </span>
              </>
            ) : (
              <>
                <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">Not installed</span>
              </>
            )}
          </div>

          {profile.daemon_version && (
            <p className="text-xs text-muted-foreground">
              Version: <span className="font-mono">{profile.daemon_version}</span>
            </p>
          )}

          {profile.tools_enabled.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {profile.tools_enabled.map((t) => (
                <Badge key={t} variant="secondary" className="text-xs capitalize">
                  {t.replace('_', ' ')}
                </Badge>
              ))}
            </div>
          )}

          <pre
            className="flex items-center justify-between rounded bg-muted px-3 py-2 text-xs font-mono cursor-pointer hover:bg-muted/80 transition-colors duration-150"
            onClick={handleCopyStatus}
          >
            <span>preto status</span>
            {copiedStatus ? (
              <Check className="h-3.5 w-3.5 ml-2 text-green-600" />
            ) : (
              <Copy className="h-3.5 w-3.5 ml-2 opacity-60" />
            )}
          </pre>
        </CardContent>
      </Card>

      {/* 2. Plan Configuration */}
      {profile.tools_enabled.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Plan Configuration</CardTitle>
            <CardDescription>Set the billing plan and mode for each tool.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {profile.tools_enabled.map((toolName) => {
              const edit = planEdits[toolName];
              const currentPlan = edit?.plan_type ?? profile.plan_types?.[toolName] ?? 'not_configured';
              const currentBilling = edit?.billing_mode ?? profile.billing_modes?.[toolName] ?? 'subscription';

              return (
                <div key={toolName} className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm font-medium capitalize w-28 shrink-0">
                    {toolName.replace('_', ' ')}
                  </span>
                  <Select
                    value={currentPlan}
                    onValueChange={(v) => setPlanEdits((prev) => ({
                      ...prev,
                      [toolName]: { plan_type: v, billing_mode: currentBilling },
                    }))}
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="max5">Max 5</SelectItem>
                      <SelectItem value="pro">Pro</SelectItem>
                      <SelectItem value="api">API</SelectItem>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="not_configured">Not configured</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={currentBilling}
                    onValueChange={(v) => setPlanEdits((prev) => ({
                      ...prev,
                      [toolName]: { plan_type: currentPlan, billing_mode: v },
                    }))}
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="subscription">Subscription</SelectItem>
                      <SelectItem value="api_key">API key</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              );
            })}

            {Object.keys(planEdits).length > 0 && (
              <Button onClick={handleSavePlanConfig} disabled={saving} className="w-full sm:w-auto">
                {saving ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</>
                ) : (
                  'Save changes'
                )}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* 3. Prompt Logging */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Prompt Logging</CardTitle>
          <CardDescription>Allow Preto to send prompt content for analysis.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Send prompt content</Label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Enables prompt quality analysis and related recommendations.
              </p>
            </div>
            <Switch
              checked={profile.privacy_send_prompts}
              onCheckedChange={handleTogglePromptLogging}
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            Prompt quality recommendations require a Pro Dev plan.
          </div>
        </CardContent>
      </Card>

      {/* 4. Digest Emails */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Digest Emails</CardTitle>
          <CardDescription>Receive a summary of your AI usage by email.</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={digestValue} onValueChange={handleDigestChange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="off">Off</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly (Monday)</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* 5. Dashboard Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dashboard Mode</CardTitle>
          <CardDescription>Choose which navigation sections to show.</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={profile.onboarding_mode}
            onValueChange={handleModeChange}
            className="space-y-2"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="developer" id="mode-dev" />
              <Label htmlFor="mode-dev" className="cursor-pointer">Developer — show AI coding tools dashboard</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="app" id="mode-app" />
              <Label htmlFor="mode-app" className="cursor-pointer">Production — show API usage and cost analytics</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="both" id="mode-both" />
              <Label htmlFor="mode-both" className="cursor-pointer">Both — show all sections</Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>
    </div>
  );
}
