import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertCircle, Check, TrendingDown, ArrowLeft, Clock } from 'lucide-react';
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

// Hardcoded recommendation data
const mockRecommendations: Record<string, any> = {
  '1': {
    id: '1',
    type: 'model_downgrade',
    title: 'Switch to GPT-3.5-Turbo for Simple Tasks',
    description: 'We detected 8,234 requests using GPT-4 for tasks that could be handled by GPT-3.5-Turbo',
    potential_savings: 164.68,
    potential_savings_percentage: 13.2,
    impact: 'high',
    effort: 'low',
    risk_level: 'low',
    affected_requests: 8234,
    evidence: [
      { metric: 'Token Range', current: '< 500 tokens', optimized: 'GPT-3.5-Turbo' },
      { metric: 'Task Complexity', current: 'Simple Q&A', optimized: 'Low complexity' },
      { metric: 'Current Cost', current: '$0.03/1K tokens', optimized: '$0.002/1K tokens' },
    ],
    implementation_guide: `// Update your API configuration
const openai = new OpenAI({
  baseURL: 'https://proxy.preto.ai/v1/openai',
  apiKey: process.env.PRETO_API_KEY,
});

// For simple tasks, use GPT-3.5-Turbo
if (taskComplexity === 'simple') {
  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo', // Changed from gpt-4
    messages: messages,
  });
}`,
    risk_assessment: {
      quality_impact: 'Minimal - GPT-3.5-Turbo performs well on simple tasks',
      rollback_difficulty: 'Easy - Simple model parameter change',
      testing_recommendation: 'A/B test on 10% of traffic for 24 hours',
    },
  },
  '2': {
    id: '2',
    type: 'caching',
    title: 'Implement Caching for Duplicate Requests',
    description: 'We found 3,456 duplicate requests with identical prompts in the last 30 days',
    potential_savings: 86.40,
    potential_savings_percentage: 6.9,
    impact: 'medium',
    effort: 'medium',
    risk_level: 'low',
    affected_requests: 3456,
    evidence: [
      { metric: 'Duplicate Requests', current: '3,456', optimized: 'Cache hits' },
      { metric: 'Cache Hit Rate', current: '0%', optimized: '~80%' },
      { metric: 'Avg Response Time', current: '1.2s', optimized: '0.05s' },
    ],
    implementation_guide: `// Implement Redis caching
import Redis from 'ioredis';
const redis = new Redis(process.env.REDIS_URL);

async function getCachedOrFetch(prompt: string) {
  const cacheKey = \`ai:\${hashPrompt(prompt)}\`;
  
  // Check cache first
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);
  
  // Fetch from API
  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
  });
  
  // Cache for 24 hours
  await redis.setex(cacheKey, 86400, JSON.stringify(response));
  return response;
}`,
    risk_assessment: {
      quality_impact: 'None - Identical requests get identical responses',
      rollback_difficulty: 'Easy - Remove caching layer',
      testing_recommendation: 'Monitor cache hit rate and response accuracy',
    },
  },
  '3': {
    id: '3',
    type: 'rate_limit',
    title: 'Implement Smart Queueing to Reduce Rate Limit Errors',
    description: 'Rate limit errors cost you $42.30 in wasted retries last month',
    potential_savings: 42.30,
    potential_savings_percentage: 3.4,
    impact: 'medium',
    effort: 'medium',
    risk_level: 'low',
    affected_requests: 1692,
    evidence: [
      { metric: 'Rate Limit Errors', current: '1,692', optimized: '< 50' },
      { metric: 'Retry Cost', current: '$42.30/month', optimized: '$1.25/month' },
      { metric: 'User Experience', current: 'Delayed responses', optimized: 'Smooth delivery' },
    ],
    implementation_guide: `// Implement request queue with rate limiting
import PQueue from 'p-queue';

const queue = new PQueue({
  concurrency: 10, // Max concurrent requests
  interval: 1000,  // Time window
  intervalCap: 50, // Max requests per window
});

async function queuedRequest(params: any) {
  return queue.add(async () => {
    return await openai.chat.completions.create(params);
  });
}`,
    risk_assessment: {
      quality_impact: 'Positive - Fewer errors, better reliability',
      rollback_difficulty: 'Easy - Remove queue wrapper',
      testing_recommendation: 'Load test with peak traffic patterns',
    },
  },
};

export default function RecommendationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  
  const recommendation = id ? mockRecommendations[id] : null;

  const handleMarkImplemented = async () => {
    toast({
      title: 'Marked as implemented',
      description: 'We\'ll track your savings over time.',
    });
    navigate('/recommendations');
  };

  const handleDismiss = async () => {
    toast({
      title: 'Recommendation dismissed',
    });
    navigate('/recommendations');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  if (!recommendation) {
    return (
      <AppLayout>
        <div className="p-6">
          <p className="text-center text-gray-500">Recommendation not found</p>
        </div>
      </AppLayout>
    );
  }

  const getSeverityColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'secondary';
    }
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Back button */}
        <Button variant="ghost" onClick={() => navigate('/recommendations')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Recommendations
        </Button>

        {/* Header */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <Badge variant={getSeverityColor(recommendation.impact) as any}>
              {recommendation.impact} impact
            </Badge>
            <Badge variant="outline">{recommendation.effort} effort</Badge>
            <Badge variant="outline">{recommendation.risk_level} risk</Badge>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{recommendation.title}</h1>
          <p className="text-gray-600 mt-2">{recommendation.description}</p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Monthly Savings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <TrendingDown className="w-5 h-5 text-green-600" />
                <span className="text-2xl font-bold text-green-600">
                  {formatCurrency(recommendation.potential_savings)}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">{recommendation.potential_savings_percentage}% cost reduction</p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Affected Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900">{recommendation.affected_requests.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">requests per month</p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Risk Level</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 capitalize">{recommendation.risk_level}</p>
              <p className="text-xs text-gray-500 mt-1">quality impact</p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Implementation</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900 capitalize">{recommendation.effort}</p>
              <p className="text-xs text-gray-500 mt-1">effort required</p>
            </CardContent>
          </Card>
        </div>

        {/* Details Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-gray-100">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="implementation">Implementation</TabsTrigger>
            <TabsTrigger value="evidence">Evidence</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>What We Found</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-700">
                  {recommendation.description}
                </p>
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Key Findings:</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                    <li>{recommendation.affected_requests.toLocaleString()} requests could be optimized</li>
                    <li>Potential monthly savings: {formatCurrency(recommendation.potential_savings)}</li>
                    <li>Cost reduction: {recommendation.potential_savings_percentage}%</li>
                    <li>Implementation effort: {recommendation.effort}</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Risk Assessment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Quality Impact</h4>
                    <p className="text-sm text-gray-700">
                      {recommendation.risk_assessment.quality_impact}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Check className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Rollback Difficulty</h4>
                    <p className="text-sm text-gray-700">
                      {recommendation.risk_assessment.rollback_difficulty}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Testing Recommendation</h4>
                    <p className="text-sm text-gray-700">
                      {recommendation.risk_assessment.testing_recommendation}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="implementation" className="space-y-6 mt-6">
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Implementation Guide</CardTitle>
                <CardDescription>Code examples to implement this optimization</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                  <pre className="text-sm text-gray-100 font-mono">
                    <code>{recommendation.implementation_guide}</code>
                  </pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="evidence" className="space-y-6 mt-6">
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Supporting Evidence</CardTitle>
                <CardDescription>Data analysis supporting this recommendation</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Metric</TableHead>
                      <TableHead>Current</TableHead>
                      <TableHead>Optimized</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recommendation.evidence.map((item: any, idx: number) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{item.metric}</TableCell>
                        <TableCell>{item.current}</TableCell>
                        <TableCell className="text-green-600 font-semibold">{item.optimized}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Actions */}
        <Card className="border-gray-200 bg-white">
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-3">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button>
                    <Check className="w-4 h-4 mr-2" />
                    Mark as Implemented
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Mark as Implemented?</AlertDialogTitle>
                    <AlertDialogDescription>
                      We'll track your savings over time and show the impact on your dashboard.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleMarkImplemented}>
                      Confirm
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline">
                    Dismiss
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Dismiss Recommendation?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This recommendation will be hidden from your list.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDismiss}>
                      Dismiss
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <Button variant="outline">
                Remind Me in 7 Days
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
