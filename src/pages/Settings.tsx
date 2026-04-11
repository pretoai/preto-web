import { useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AppLayout from '@/components/layouts/AppLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SettingsGeneral from './settings/SettingsGeneral';
import SettingsApiKeys from './settings/SettingsApiKeys';
import SettingsTeam from './settings/SettingsTeam';
import SettingsBilling from './settings/SettingsBilling';
import SettingsPrivacy from './settings/SettingsPrivacy';
import SettingsBudget from './settings/SettingsBudget';
import SettingsRouting from './settings/SettingsRouting';
import SettingsWebhooks from './settings/SettingsWebhooks';
import SettingsGuardrails from './settings/SettingsGuardrails';
import SettingsCache from './settings/SettingsCache';
import SettingsDeveloper from './settings/SettingsDeveloper';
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
import { useState } from 'react';

const HIDDEN_TABS = ['integrations', 'caching'];
const VALID_TABS = ['general', 'api-keys', 'team', 'billing', 'privacy', 'budget', 'cache', 'routing', 'webhooks', 'guardrails', 'developer'];

export default function Settings() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentTab = location.pathname.split('/').pop() || 'general';
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Redirect hidden tabs to general
  useEffect(() => {
    if (HIDDEN_TABS.includes(currentTab) || !VALID_TABS.includes(currentTab)) {
      navigate('/settings/general', { replace: true });
    }
  }, [currentTab, navigate]);

  const handleTabChange = (value: string) => {
    if (hasUnsavedChanges && currentTab === 'general') {
      setPendingTab(value);
    } else {
      navigate(`/settings/${value}`);
    }
  };

  const handleConfirmTabChange = () => {
    if (pendingTab) {
      setHasUnsavedChanges(false);
      navigate(`/settings/${pendingTab}`);
      setPendingTab(null);
    }
  };

  const handleDirtyChange = useCallback((dirty: boolean) => {
    setHasUnsavedChanges(dirty);
  }, []);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your workspace and preferences</p>
        </div>

        <Tabs value={VALID_TABS.includes(currentTab) ? currentTab : 'general'} onValueChange={handleTabChange} className="w-full">
          <div className="overflow-x-auto pb-2">
            <TabsList className="inline-flex w-auto">
              <TabsTrigger value="general" className="whitespace-nowrap">General</TabsTrigger>
              <TabsTrigger value="api-keys" className="whitespace-nowrap">API Keys</TabsTrigger>
              <TabsTrigger value="team" className="whitespace-nowrap">Team</TabsTrigger>
              <TabsTrigger value="billing" className="whitespace-nowrap">Billing</TabsTrigger>
              <TabsTrigger value="privacy" className="whitespace-nowrap">Privacy</TabsTrigger>
              <TabsTrigger value="budget" className="whitespace-nowrap">Budget</TabsTrigger>
              <TabsTrigger value="cache" className="whitespace-nowrap">Response Cache</TabsTrigger>
              <TabsTrigger value="routing" className="whitespace-nowrap">Auto-Routing</TabsTrigger>
              <TabsTrigger value="webhooks" className="whitespace-nowrap">Webhooks</TabsTrigger>
              <TabsTrigger value="guardrails" className="whitespace-nowrap">Guardrails</TabsTrigger>
              <TabsTrigger value="developer" className="whitespace-nowrap">Developer</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="general">
            <SettingsGeneral onDirtyChange={handleDirtyChange} />
          </TabsContent>

          <TabsContent value="api-keys">
            <SettingsApiKeys />
          </TabsContent>

          <TabsContent value="team">
            <SettingsTeam />
          </TabsContent>

          <TabsContent value="billing">
            <SettingsBilling />
          </TabsContent>

          <TabsContent value="privacy">
            <SettingsPrivacy />
          </TabsContent>

          <TabsContent value="budget">
            <SettingsBudget />
          </TabsContent>

          <TabsContent value="cache">
            <SettingsCache />
          </TabsContent>

          <TabsContent value="routing">
            <SettingsRouting />
          </TabsContent>

          <TabsContent value="webhooks">
            <SettingsWebhooks />
          </TabsContent>

          <TabsContent value="guardrails">
            <SettingsGuardrails />
          </TabsContent>

          <TabsContent value="developer">
            <SettingsDeveloper />
          </TabsContent>
        </Tabs>

        <AlertDialog open={!!pendingTab} onOpenChange={() => setPendingTab(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Unsaved changes</AlertDialogTitle>
              <AlertDialogDescription>
                You have unsaved changes on this tab. If you leave now, your changes will be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Stay on this tab</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmTabChange}>
                Discard changes
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
