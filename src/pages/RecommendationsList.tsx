import { useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Lightbulb, TrendingDown, ArrowRight, CheckCircle } from 'lucide-react';

// Hardcoded mock data
const mockRecommendations = [
  {
    id: '1',
    type: 'model_downgrade',
    title: 'Switch simple tasks to GPT-3.5 Turbo',
    description: '8,234 requests with <500 tokens could use a cheaper model',
    severity: 'high' as const,
    monthly_savings: 156.80,
    affected_requests: 8234,
    effort: 'easy' as const,
    risk_level: 'low' as const,
    status: 'active' as const,
  },
  {
    id: '2',
    type: 'duplicate_caching',
    title: 'Cache duplicate prompts',
    description: '2,145 identical prompts detected in the last 7 days',
    severity: 'medium' as const,
    monthly_savings: 89.40,
    affected_requests: 2145,
    effort: 'medium' as const,
    risk_level: 'low' as const,
    status: 'active' as const,
  },
  {
    id: '3',
    type: 'prompt_optimization',
    title: 'Optimize bloated prompts',
    description: '1,523 prompts exceed 2000 tokens with repetitive content',
    severity: 'medium' as const,
    monthly_savings: 66.30,
    affected_requests: 1523,
    effort: 'hard' as const,
    risk_level: 'medium' as const,
    status: 'active' as const,
  },
  {
    id: '4',
    type: 'rate_limit_waste',
    title: 'Implement smart queueing',
    description: '456 requests failed due to rate limits, costing $23.40 in retries',
    severity: 'low' as const,
    monthly_savings: 23.40,
    affected_requests: 456,
    effort: 'medium' as const,
    risk_level: 'low' as const,
    status: 'active' as const,
  },
];

const mockImplementedRecommendations = [
  {
    id: '5',
    type: 'model_downgrade',
    title: 'Switched summarization to GPT-3.5',
    description: 'Implemented on Jan 15, 2026',
    severity: 'high' as const,
    monthly_savings: 124.50,
    affected_requests: 5234,
    effort: 'easy' as const,
    risk_level: 'low' as const,
    status: 'implemented' as const,
  },
];

export default function RecommendationsList() {
  const [activeTab, setActiveTab] = useState<'active' | 'implemented' | 'dismissed'>('active');
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [sortBy, setSortBy] = useState<'savings' | 'ease'>('savings');
  
  const requestCount = 12567; // Hardcoded request count
  const allRecommendations = activeTab === 'active' ? mockRecommendations : 
                             activeTab === 'implemented' ? mockImplementedRecommendations : 
                             [];
  const recommendations = allRecommendations;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const filteredRecs = recommendations
    .filter(rec => filter === 'all' || rec.severity === filter)
    .sort((a, b) => {
      if (sortBy === 'savings') {
        return b.monthly_savings - a.monthly_savings;
      }
      return a.effort.localeCompare(b.effort);
    });

  const totalSavings = recommendations.reduce((sum, rec) => sum + rec.monthly_savings, 0);
  const savingsPercentage = totalSavings > 0 ? 25 : 0;

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'model_downgrade':
        return '⬇️';
      case 'duplicate_caching':
        return '💾';
      case 'rate_limit_waste':
        return '⚡';
      case 'cheaper_embeddings':
        return '🔤';
      case 'prompt_optimization':
        return '✂️';
      default:
        return '💡';
    }
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Recommendations</h1>
          <p className="text-gray-600 mt-1">AI-powered cost optimization opportunities</p>
        </div>

        {/* Summary Card */}
        <Card className="border-success bg-success-light">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Potential Savings</p>
                <p className="text-4xl font-bold text-success">{formatCurrency(totalSavings)}</p>
                <p className="text-sm text-gray-600 mt-1">
                  {savingsPercentage}% reduction • {recommendations.length} opportunities
                </p>
              </div>
              <div className="hidden md:flex items-center space-x-4">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-danger flex items-center justify-center mb-2">
                    <span className="text-2xl font-bold text-white">
                      {recommendations.filter(r => r.severity === 'high').length}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">High</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-warning flex items-center justify-center mb-2">
                    <span className="text-2xl font-bold text-white">
                      {recommendations.filter(r => r.severity === 'medium').length}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">Medium</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-info flex items-center justify-center mb-2">
                    <span className="text-2xl font-bold text-white">
                      {recommendations.filter(r => r.severity === 'low').length}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">Low</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
          <TabsList className="inline-flex w-auto bg-gray-100">
            <TabsTrigger value="active" className="data-[state=active]:bg-white">Active</TabsTrigger>
            <TabsTrigger value="implemented" className="data-[state=active]:bg-white">Implemented</TabsTrigger>
            <TabsTrigger value="dismissed" className="data-[state=active]:bg-white">Dismissed</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-6 mt-6">
            {/* Filters */}
            <div className="flex flex-wrap gap-4">
              <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Impact Levels</SelectItem>
                  <SelectItem value="high">High Impact</SelectItem>
                  <SelectItem value="medium">Medium Impact</SelectItem>
                  <SelectItem value="low">Low Impact</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="savings">Sort by Savings</SelectItem>
                  <SelectItem value="ease">Sort by Ease</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Recommendations List */}
            {filteredRecs.length > 0 ? (
              <div className="space-y-4">
                {filteredRecs.map((rec) => (
                  <Card key={rec.id} className="border-gray-200 bg-white hover:border-brand-primary transition-colors">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="text-4xl">{getRecommendationIcon(rec.type)}</div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <Badge
                                className={
                                  rec.severity === 'high'
                                    ? 'bg-danger text-white'
                                    : rec.severity === 'medium'
                                    ? 'bg-warning text-white'
                                    : 'bg-info text-white'
                                }
                              >
                                {rec.severity} impact
                              </Badge>
                              <Badge variant="outline" className="border-gray-300 text-gray-700">{rec.effort} effort</Badge>
                              <Badge variant="outline" className="border-gray-300 text-gray-700">{rec.risk_level} risk</Badge>
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">{rec.title}</h3>
                            <p className="text-gray-600 mb-3">{rec.description}</p>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span>{rec.affected_requests.toLocaleString()} requests affected</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right ml-6">
                          <div className="flex items-center space-x-2 mb-2">
                            <TrendingDown className="w-5 h-5 text-success" />
                            <span className="text-2xl font-bold text-success">
                              {formatCurrency(rec.monthly_savings)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mb-4">per month</p>
                          <Button asChild>
                            <Link to={`/recommendations/${rec.id}`}>
                              View Details
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : recommendations.length === 0 && requestCount < 100 ? (
              <Card className="border-gray-200 bg-white">
                <CardContent className="py-12">
                  <div className="text-center max-w-md mx-auto">
                    <Lightbulb className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Analyzing your usage...</h3>
                    <p className="text-gray-600 mb-6">
                      We need at least 100 requests to generate meaningful recommendations
                    </p>
                    <div className="space-y-2">
                      <Progress value={(requestCount / 100) * 100} className="h-2" />
                      <p className="text-sm text-gray-500">{requestCount} / 100 requests</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : recommendations.length === 0 ? (
              <Card className="border-gray-200 bg-white">
                <CardContent className="py-12">
                  <div className="text-center">
                    <CheckCircle className="w-16 h-16 mx-auto mb-4 text-success" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No optimization opportunities found</h3>
                    <p className="text-gray-600">Your usage looks efficient! Keep up the good work.</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-gray-200 bg-white">
                <CardContent className="py-12">
                  <div className="text-center">
                    <p className="text-gray-600">No recommendations match your filters</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
