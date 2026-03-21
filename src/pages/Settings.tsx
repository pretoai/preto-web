import { useState } from 'react';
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
import SettingsGuardrails from './settings/SettingsGuardrails';
import SettingsWebhooks from './settings/SettingsWebhooks';
import SettingsIntegrations from './settings/SettingsIntegrations';
import SettingsCache from './settings/SettingsCache';

export default function Settings() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentTab = location.pathname.split('/').pop() || 'general';

  const handleTabChange = (value: string) => {
    navigate(`/settings/${value}`);
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your workspace and preferences</p>
        </div>

        <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
          <div className="overflow-x-auto pb-2">
            <TabsList className="inline-flex w-auto">
              <TabsTrigger value="general" className="whitespace-nowrap">General</TabsTrigger>
              <TabsTrigger value="api-keys" className="whitespace-nowrap">API Keys</TabsTrigger>
              <TabsTrigger value="team" className="whitespace-nowrap">Team</TabsTrigger>
              <TabsTrigger value="billing" className="whitespace-nowrap">Billing</TabsTrigger>
              <TabsTrigger value="privacy" className="whitespace-nowrap">Privacy</TabsTrigger>
              <TabsTrigger value="budget" className="whitespace-nowrap">Budget</TabsTrigger>
              <TabsTrigger value="routing" className="whitespace-nowrap">Auto-Routing</TabsTrigger>
              <TabsTrigger value="guardrails" className="whitespace-nowrap">Guardrails</TabsTrigger>
              <TabsTrigger value="webhooks" className="whitespace-nowrap">Webhooks</TabsTrigger>
              <TabsTrigger value="integrations" className="whitespace-nowrap">Integrations</TabsTrigger>
              <TabsTrigger value="caching" className="whitespace-nowrap">Caching</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="general">
            <SettingsGeneral />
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

          <TabsContent value="routing">
            <SettingsRouting />
          </TabsContent>

          <TabsContent value="guardrails">
            <SettingsGuardrails />
          </TabsContent>

          <TabsContent value="webhooks">
            <SettingsWebhooks />
          </TabsContent>

          <TabsContent value="integrations">
            <SettingsIntegrations />
          </TabsContent>

          <TabsContent value="caching">
            <SettingsCache />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
