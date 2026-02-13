import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { AlertCircle, Download, Trash2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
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

export default function SettingsPrivacy() {
  const { toast } = useToast();
  const [promptLogging, setPromptLogging] = useState(true);
  const [initialPromptLogging, setInitialPromptLogging] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  
  // Track if settings have changed
  const hasChanges = promptLogging !== initialPromptLogging;

  const handleSave = async () => {
    setSaving(true);
    // Simulate API call
    setTimeout(() => {
      setSaving(false);
      setInitialPromptLogging(promptLogging);
      toast({
        title: 'Settings saved',
        description: 'Your privacy settings have been updated.',
      });
    }, 1000);
  };

  const handleExportData = async () => {
    setExporting(true);
    // Simulate async export
    setTimeout(() => {
      setExporting(false);
      toast({
        title: 'Export ready',
        description: 'Your data export has been downloaded.',
      });
    }, 2000);
  };

  const handleDeleteWorkspace = () => {
    toast({
      title: 'Workspace deleted',
      description: 'Your workspace and all data have been permanently deleted.',
      variant: 'destructive',
    });
  };

  return (
    <div className="space-y-6">
      {/* Prompt Logging */}
      <Card className="border-gray-200 bg-white">
        <CardHeader>
          <CardTitle>Prompt Logging</CardTitle>
          <CardDescription>Control what data we store from your API requests</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1 flex-1 max-w-2xl">
              <Label htmlFor="prompt-logging" className="text-base text-gray-900">
                Store Full Prompts and Completions
              </Label>
              <p className="text-xs text-gray-600 leading-relaxed">
                When enabled, we store the full text of your prompts and AI responses for detailed analysis.
                When disabled, we only store metadata (tokens, cost, model).
              </p>
            </div>
            <Switch
              id="prompt-logging"
              checked={promptLogging}
              onCheckedChange={setPromptLogging}
              className="ml-4"
            />
          </div>

          <div className="space-y-2">
            <div className={`p-4 rounded-lg border transition-colors ${
              promptLogging 
                ? 'bg-success-light border-success' 
                : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-start space-x-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  promptLogging ? 'bg-success' : 'bg-gray-300'
                }`}>
                  <span className="text-white text-xs font-bold">ON</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Full Logging Enabled</p>
                  <p className="text-xs text-gray-600">
                    Prompts, completions, tokens, costs, and metadata are stored
                  </p>
                </div>
              </div>
            </div>
            
            <div className={`p-4 rounded-lg border transition-colors ${
              !promptLogging 
                ? 'bg-gray-50 border-gray-300' 
                : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-start space-x-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  !promptLogging ? 'bg-gray-600' : 'bg-gray-200'
                }`}>
                  <span className={`text-xs font-bold ${!promptLogging ? 'text-white' : 'text-gray-400'}`}>OFF</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Metadata Only</p>
                  <p className="text-xs text-gray-600">
                    Only tokens, costs, model names, and timestamps are stored
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-brand-primary-light border-l-4 border-brand-primary p-4 rounded-lg flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-1">Privacy Guarantee</p>
              <p className="text-xs text-gray-700">
                Your prompts and completions are never shared with third parties or used to train AI models.
                All data is encrypted at rest and in transit.
              </p>
            </div>
          </div>

          <Button onClick={handleSave} disabled={!hasChanges || saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardContent>
      </Card>

      {/* Data Retention */}
      <Card className="border-gray-200 bg-white">
        <CardHeader>
          <CardTitle>Data Retention</CardTitle>
          <CardDescription>How long we keep your data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200">
              <div>
                <p className="font-medium text-gray-900">Current Plan Retention</p>
                <p className="text-sm text-gray-600">Free Plan: 7 days</p>
              </div>
              <Button variant="outline" asChild>
                <a href="/settings/billing">Upgrade for Longer Retention</a>
              </Button>
            </div>

            <div className="bg-warning-light border-l-4 border-warning p-4 rounded-lg">
              <p className="text-xs text-gray-700">
                Data older than your plan's retention period is automatically deleted. Upgrade to Pro (90 days)
                or Business (1 year) for longer retention.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Export */}
      <Card className="border-gray-200 bg-white">
        <CardHeader>
          <CardTitle>Data Export</CardTitle>
          <CardDescription>Download all your data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Export all your workspace data including requests, recommendations, alerts, and settings
              in JSON format.
            </p>
            <Button variant="outline" onClick={handleExportData} disabled={exporting}>
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Preparing export...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export All Data
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-danger bg-white">
        <CardHeader>
          <CardTitle className="text-danger">Danger Zone</CardTitle>
          <CardDescription>Irreversible actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg border border-danger/50 bg-danger/5">
              <div>
                <p className="font-medium text-gray-900">Delete Workspace</p>
                <p className="text-sm text-gray-600">
                  Permanently delete this workspace and all associated data
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="bg-danger hover:bg-danger/90 text-white">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Workspace
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete your workspace,
                      all team members, API keys, request logs, and all other data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteWorkspace}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Yes, delete everything
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
