import { useNavigate, useParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AppLayout from '@/components/layouts/AppLayout';
import OverviewContent from './developer/OverviewContent';
import SessionsContent from './developer/SessionsContent';
import RecommendationsContent from './developer/RecommendationsContent';
import ToolsContent from './developer/ToolsContent';
import QuotaContent from './developer/QuotaContent';
import DigestContent from './developer/DigestContent';

const VALID_TABS = ['overview', 'sessions', 'recommendations', 'tools', 'quota', 'digest'] as const;
type Tab = (typeof VALID_TABS)[number];

function isValidTab(v: string | undefined): v is Tab {
  return VALID_TABS.includes(v as Tab);
}

export default function DeveloperDashboard() {
  const { tab } = useParams<{ tab?: string }>();
  const navigate = useNavigate();
  const activeTab: Tab = isValidTab(tab) ? tab : 'overview';

  const handleTabChange = (value: string) => {
    navigate(`/developer/${value}`, { replace: true });
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-4">
        <div>
          <h1 className="text-xl font-semibold">Developer Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            AI coding tool telemetry, cost tracking, and recommendations
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="flex flex-wrap gap-1 h-auto">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="tools">Tools</TabsTrigger>
            <TabsTrigger value="quota">Quota</TabsTrigger>
            <TabsTrigger value="digest">Digest</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <OverviewContent />
          </TabsContent>

          <TabsContent value="sessions" className="mt-4">
            <SessionsContent />
          </TabsContent>

          <TabsContent value="recommendations" className="mt-4">
            <RecommendationsContent />
          </TabsContent>

          <TabsContent value="tools" className="mt-4">
            <ToolsContent />
          </TabsContent>

          <TabsContent value="quota" className="mt-4">
            <QuotaContent />
          </TabsContent>

          <TabsContent value="digest" className="mt-4">
            <DigestContent />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
