import { useNavigate, useParams } from 'react-router-dom';
import AppLayout from '@/components/layouts/AppLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ForecastingContent } from './Forecasting';
import { ComparisonContent } from './Comparison';
import { CostAllocationContent } from './CostAllocation';

const VALID_TABS = ['forecasting', 'comparison', 'allocation'];

export default function CostInsights() {
  const navigate = useNavigate();
  const { tab } = useParams<{ tab?: string }>();
  const currentTab = tab && VALID_TABS.includes(tab) ? tab : 'forecasting';

  const handleTabChange = (value: string) => {
    navigate(`/cost-insights/${value}`);
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Cost Insights</h1>
          <p className="text-muted-foreground mt-1">Forecast, compare, and allocate your AI costs</p>
        </div>

        <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="inline-flex w-auto">
            <TabsTrigger value="forecasting" className="whitespace-nowrap">Forecasting</TabsTrigger>
            <TabsTrigger value="comparison" className="whitespace-nowrap">Comparison</TabsTrigger>
            <TabsTrigger value="allocation" className="whitespace-nowrap">Cost Allocation</TabsTrigger>
          </TabsList>

          <TabsContent value="forecasting" className="mt-6">
            <ForecastingContent />
          </TabsContent>

          <TabsContent value="comparison" className="mt-6">
            <ComparisonContent />
          </TabsContent>

          <TabsContent value="allocation" className="mt-6">
            <CostAllocationContent />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
