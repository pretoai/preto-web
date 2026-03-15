import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import { Button } from '@/components/ui/button';
import { Events } from '@/lib/analytics/events';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OnboardingLayout from '@/components/auth/OnboardingLayout';
import CodeBlock from '@/components/auth/CodeBlock';
import { Tag, User, Globe } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { API_CONFIG } from '@/config/api';

export default function OnboardingTags() {
  const navigate = useNavigate();
  const ph = usePostHog();
  const { completeOnboarding } = useAuth();
  const selectedProvider = (sessionStorage.getItem('onboarding_provider') || 'openai') as 'openai' | 'anthropic' | 'nvidia';

  useEffect(() => {
    ph?.capture(Events.ONBOARDING_TAGS_VIEWED);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const BASE_PROXY_URL = API_CONFIG.proxyURL.replace(/\/openai$/, '');

  const PROVIDER_CONFIG = {
    openai: {
      proxyPath: `${BASE_PROXY_URL}/openai`,
      model: 'gpt-4',
      curlEndpoint: `${BASE_PROXY_URL}/openai/chat/completions`,
      curlAuthHeader: '-H "Authorization: Bearer sk-..."',
    },
    anthropic: {
      proxyPath: `${BASE_PROXY_URL}/anthropic`,
      model: 'claude-haiku-4-5-20251001',
      curlEndpoint: `${BASE_PROXY_URL}/anthropic/messages`,
      curlAuthHeader: '-H "x-api-key: sk-ant-..."',
    },
    nvidia: {
      proxyPath: `${BASE_PROXY_URL}/nvidia`,
      model: 'meta/llama-3.1-70b-instruct',
      curlEndpoint: `${BASE_PROXY_URL}/nvidia/chat/completions`,
      curlAuthHeader: '-H "Authorization: Bearer nvapi-..."',
    },
  };

  const cfg = PROVIDER_CONFIG[selectedProvider];

  const pythonCode = `response = client.chat.completions.create(
    model="${cfg.model}",
    messages=[{"role": "user", "content": "Summarize this"}],
    extra_headers={
        "X-Preto-Feature": "summarize",
        "X-Preto-User-Id": "user_123",
        "X-Preto-Environment": "production"
    }
)`;

  const nodejsCode = `const response = await client.chat.completions.create({
    model: '${cfg.model}',
    messages: [{ role: 'user', content: 'Summarize this' }],
}, {
    headers: {
        'X-Preto-Feature': 'summarize',
        'X-Preto-User-Id': 'user_123',
        'X-Preto-Environment': 'production'
    }
});`;

  const curlCode = `curl ${cfg.curlEndpoint} \\
  ${cfg.curlAuthHeader} \\
  -H "X-Preto-Key: pk_live_..." \\
  -H "X-Preto-Feature: summarize" \\
  -H "X-Preto-User-Id: user_123" \\
  -H "X-Preto-Environment: production" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "${cfg.model}", "messages": [{"role": "user", "content": "Summarize this"}]}'`;

  const handleBack = () => {
    navigate('/onboarding/verify');
  };

  const handleComplete = async () => {
    ph?.capture(Events.ONBOARDING_COMPLETED);
    await completeOnboarding();
    navigate('/dashboard');
  };

  return (
    <OnboardingLayout
      step={3}
      footer={
        <>
          <Button variant="ghost" onClick={handleBack}>
            ← Back
          </Button>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={handleComplete}
              className="text-gray-500"
            >
              Skip — I'll add tags later
            </Button>
            <Button
              onClick={handleComplete}
              className="bg-brand-primary hover:bg-brand-primary-hover h-11 px-6 text-base"
            >
              Go to Dashboard →
            </Button>
          </div>
        </>
      }
    >
      {/* Heading */}
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        Tag your requests{' '}
        <span className="font-normal text-gray-400">(optional)</span>
      </h1>
      <p className="text-sm text-gray-500 mb-6">
        Add custom headers to see cost breakdowns by feature, user, and environment.
      </p>

      {/* Tag Cards */}
      <div className="space-y-3 mb-6">
        {/* X-Preto-Feature */}
        <div className="border border-gray-200 rounded-lg p-5">
          <div className="flex items-start space-x-3 mb-2">
            <Tag className="w-6 h-6 text-brand-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-mono text-sm font-semibold text-gray-900 mb-1">
                X-Preto-Feature
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                Tag which product feature triggered this API call.
              </p>
              <p className="text-xs font-mono text-gray-400 mb-2">
                Examples: chat, summarize, code-gen, search
              </p>
              <p className="text-xs font-medium text-green-600">
                ✓ Unlocks: Cost by Feature breakdown
              </p>
            </div>
          </div>
        </div>

        {/* X-Preto-User-Id */}
        <div className="border border-gray-200 rounded-lg p-5">
          <div className="flex items-start space-x-3 mb-2">
            <User className="w-6 h-6 text-brand-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-mono text-sm font-semibold text-gray-900 mb-1">
                X-Preto-User-Id
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                Tag which of YOUR end-users triggered this call.
              </p>
              <p className="text-xs font-mono text-gray-400 mb-2">
                Examples: user_123, cust_abc, team_sales
              </p>
              <p className="text-xs font-medium text-green-600">
                ✓ Unlocks: Cost per User breakdown
              </p>
            </div>
          </div>
        </div>

        {/* X-Preto-Environment */}
        <div className="border border-gray-200 rounded-lg p-5">
          <div className="flex items-start space-x-3 mb-2">
            <Globe className="w-6 h-6 text-brand-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-mono text-sm font-semibold text-gray-900 mb-1">
                X-Preto-Environment
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                Tag the deployment environment. Helps filter out dev/test noise.
              </p>
              <p className="text-xs font-mono text-gray-400 mb-2">
                Examples: production, staging, development
              </p>
              <p className="text-xs font-medium text-green-600">
                ✓ Unlocks: Environment filter across all views
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Code Example */}
      <div>
        <p className="text-sm text-gray-700 font-medium mb-3">
          Here's what it looks like in code:
        </p>
        <Tabs defaultValue="python" className="w-full">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="python">Python</TabsTrigger>
            <TabsTrigger value="nodejs">Node.js</TabsTrigger>
            <TabsTrigger value="curl">cURL</TabsTrigger>
          </TabsList>
          <TabsContent value="python" className="mt-0">
            <CodeBlock code={pythonCode} language="python" />
          </TabsContent>
          <TabsContent value="nodejs" className="mt-0">
            <CodeBlock code={nodejsCode} language="javascript" />
          </TabsContent>
          <TabsContent value="curl" className="mt-0">
            <CodeBlock code={curlCode} language="bash" />
          </TabsContent>
        </Tabs>
        <p className="text-xs text-gray-400 italic mt-2">
          All headers are optional. Add them gradually — you can start with just X-Preto-Feature
          and add others later.
        </p>
      </div>
    </OnboardingLayout>
  );
}
