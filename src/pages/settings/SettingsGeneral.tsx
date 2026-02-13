import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

// Hardcoded mock data
const mockWorkspace = {
  id: '1',
  name: 'Acme Corp',
  timezone: 'America/New_York',
  currency: 'USD',
  weekly_report_enabled: true,
  weekly_report_email: 'team@acme.com',
};

export default function SettingsGeneral() {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [workspace, setWorkspace] = useState(mockWorkspace);
  const [originalWorkspace] = useState(mockWorkspace);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Simulate save
      await new Promise(resolve => setTimeout(resolve, 500));
      setHasChanges(false);
      toast({
        title: 'Settings saved',
        description: 'Your workspace settings have been updated.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save settings',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-gray-200">
        <CardHeader>
          <CardTitle>Workspace Settings</CardTitle>
          <CardDescription>Manage your workspace configuration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="workspace-name">Workspace Name</Label>
            <Input
              id="workspace-name"
              value={workspace.name}
              onChange={(e) => setWorkspace({ ...workspace, name: e.target.value })}
            />
          </div>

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
                <SelectItem value="UTC">UTC</SelectItem>
                <SelectItem value="America/New_York">Eastern Time</SelectItem>
                <SelectItem value="America/Chicago">Central Time</SelectItem>
                <SelectItem value="America/Denver">Mountain Time</SelectItem>
                <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                <SelectItem value="Europe/London">London</SelectItem>
                <SelectItem value="Europe/Paris">Paris</SelectItem>
                <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
              </SelectContent>
            </Select>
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
                <SelectItem value="USD">USD ($)</SelectItem>
                <SelectItem value="EUR">EUR (€)</SelectItem>
                <SelectItem value="GBP">GBP (£)</SelectItem>
                <SelectItem value="JPY">JPY (¥)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between pt-4">
            <div className="space-y-0.5">
              <Label htmlFor="weekly-report">Weekly Email Report</Label>
              <p className="text-sm text-gray-500">
                Receive a weekly summary of your AI costs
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
                placeholder="email@example.com"
                value={workspace.weekly_report_email || ''}
                onChange={(e) =>
                  setWorkspace({ ...workspace, weekly_report_email: e.target.value })
                }
              />
            </div>
          )}

          <div className="pt-4">
            <Button onClick={handleSave} disabled={saving || !hasChanges}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
