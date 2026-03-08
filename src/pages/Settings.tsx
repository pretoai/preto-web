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
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600 mt-1">Manage your workspace and preferences</p>
        </div>

        <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
          <div className="overflow-x-auto pb-2">
            <TabsList className="inline-flex w-auto bg-gray-100">
              <TabsTrigger value="general" className="data-[state=active]:bg-white whitespace-nowrap">General</TabsTrigger>
              <TabsTrigger value="api-keys" className="data-[state=active]:bg-white whitespace-nowrap">API Keys</TabsTrigger>
              <TabsTrigger value="team" className="data-[state=active]:bg-white whitespace-nowrap">Team</TabsTrigger>
              <TabsTrigger value="billing" className="data-[state=active]:bg-white whitespace-nowrap">Billing</TabsTrigger>
              <TabsTrigger value="privacy" className="data-[state=active]:bg-white whitespace-nowrap">Privacy</TabsTrigger>
              <TabsTrigger value="budget" className="data-[state=active]:bg-white whitespace-nowrap">Budget</TabsTrigger>
              <TabsTrigger value="routing" className="data-[state=active]:bg-white whitespace-nowrap">Auto-Routing</TabsTrigger>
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
        </Tabs>
      </div>
    </AppLayout>
  );
}
