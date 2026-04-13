import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { usePostHog } from 'posthog-js/react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Events } from '@/lib/analytics/events';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OnboardingLayout from '@/components/auth/OnboardingLayout';
import CodeBlock from '@/components/auth/CodeBlock';
import { Tag, User, Globe, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { API_CONFIG } from '@/config/api';

export default function OnboardingTags() {
  const navigate = useNavigate();
  const ph = usePostHog();
  const { completeOnboarding } = useAuth();
  const selectedProvider = (sessionStorage.getItem('onboarding_provider') || 'openai') as 'openai' | 'anthropic' | 'nvidia' | 'gemini';
  const [showCelebration, setShowCelebration] = useState(false);

  // Interactive tag inputs
  const [featureValue, setFeatureValue] = useState('summarize');
  const [userIdValue, setUserIdValue] = useState('user_123');
  const [envValue, setEnvValue] = useState('production');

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
    gemini: {
      proxyPath: `${BASE_PROXY_URL}/gemini-openai`,
      model: 'gemini-2.5-flash',
      curlEndpoint: `${BASE_PROXY_URL}/gemini/models/gemini-2.5-flash:generateContent`,
      curlAuthHeader: '-H "x-goog-api-key: AIza-..."',
    },
  };

  const cfg = PROVIDER_CONFIG[selectedProvider];

  // Code examples update live from inputs
  const pythonCode = `response = client.chat.completions.create(
    model="${cfg.model}",
    messages=[{"role": "user", "content": "Summarize this"}],
    extra_headers={
        "X-Preto-Feature": "${featureValue}",
        "X-Preto-User-Id": "${userIdValue}",
        "X-Preto-Environment": "${envValue}"
    }
)`;

  const nodejsCode = `const response = await client.chat.completions.create({
    model: '${cfg.model}',
    messages: [{ role: 'user', content: 'Summarize this' }],
}, {
    headers: {
        'X-Preto-Feature': '${featureValue}',
        'X-Preto-User-Id': '${userIdValue}',
        'X-Preto-Environment': '${envValue}'
    }
});`;

  const curlCode = `curl ${cfg.curlEndpoint} \\
  ${cfg.curlAuthHeader} \\
  -H "X-Preto-Key: pk_live_..." \\
  -H "X-Preto-Feature: ${featureValue}" \\
  -H "X-Preto-User-Id: ${userIdValue}" \\
  -H "X-Preto-Environment: ${envValue}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "${cfg.model}", "messages": [{"role": "user", "content": "Summarize this"}]}'`;

  const handleBack = () => {
    navigate('/onboarding/verify');
  };

  const handleComplete = async () => {
    ph?.capture(Events.ONBOARDING_COMPLETED);
    setShowCelebration(true);
    await completeOnboarding();
    // Brief celebration before navigating
    setTimeout(() => {
      navigate('/dashboard');
    }, 1500);
  };

  if (showCelebration) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <motion.div
          className="text-center"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <motion.div
            className="w-20 h-20 rounded-full bg-brand-primary/20 border border-brand-primary/30 flex items-center justify-center mx-auto mb-6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 300 }}
          >
            <Sparkles className="w-10 h-10 text-brand-primary" />
          </motion.div>
          <motion.h2
            className="text-2xl font-bold text-white mb-2"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            You're all set!
          </motion.h2>
          <motion.p
            className="text-gray-500"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            Taking you to your dashboard...
          </motion.p>
        </motion.div>
      </div>
    );
  }

  return (
    <OnboardingLayout
      step={3}
      footer={
        <>
          <Button variant="ghost" onClick={handleBack} className="text-gray-400 hover:text-white">
            ← Back
          </Button>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={handleComplete}
              className="text-gray-500 hover:text-gray-300"
            >
              Skip — I'll add tags later
            </Button>
            <Button
              onClick={handleComplete}
              className="bg-brand-primary hover:bg-brand-primary-hover text-[#0A0A0A] font-semibold h-11 px-6 text-base"
            >
              Go to Dashboard →
            </Button>
          </div>
        </>
      }
    >
      {/* Heading */}
      <h1 className="text-2xl font-bold text-white mb-2">
        Tag your requests{' '}
        <span className="font-normal text-gray-600">(optional)</span>
      </h1>
      <p className="text-sm text-gray-400 mb-6">
        Add custom headers to see cost breakdowns by feature, user, and environment.
      </p>

      {/* Tag Cards */}
      <div className="space-y-3 mb-6">
        {/* X-Preto-Feature — Recommended */}
        <div className="border border-brand-primary/30 bg-brand-primary/5 rounded-lg p-5 relative">
          <div className="absolute -top-2.5 right-4">
            <span className="px-2 py-0.5 bg-brand-primary text-[#0A0A0A] text-xs font-semibold rounded-full">
              Recommended
            </span>
          </div>
          <div className="flex items-start space-x-3 mb-3">
            <Tag className="w-6 h-6 text-brand-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-mono text-sm font-semibold text-gray-200 mb-1">
                X-Preto-Feature
              </h3>
              <p className="text-sm text-gray-400 mb-2">
                Tag which product feature triggered this API call.
              </p>
              <Input
                value={featureValue}
                onChange={(e) => setFeatureValue(e.target.value)}
                placeholder="e.g., chat, summarize, code-gen"
                className="h-8 text-sm font-mono bg-[#1a1a1a] border-[#2a2a2a] text-gray-200 placeholder:text-gray-600 max-w-[280px]"
              />
              <p className="text-xs font-medium text-brand-primary mt-2">
                ✓ Unlocks: Cost by Feature breakdown
              </p>
            </div>
          </div>
        </div>

        {/* X-Preto-User-Id */}
        <div className="border border-[#2a2a2a] bg-[#1a1a1a] rounded-lg p-5">
          <div className="flex items-start space-x-3 mb-3">
            <User className="w-6 h-6 text-brand-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-mono text-sm font-semibold text-gray-200 mb-1">
                X-Preto-User-Id
              </h3>
              <p className="text-sm text-gray-400 mb-2">
                Tag which of YOUR end-users triggered this call.
              </p>
              <Input
                value={userIdValue}
                onChange={(e) => setUserIdValue(e.target.value)}
                placeholder="e.g., user_123, cust_abc"
                className="h-8 text-sm font-mono bg-[#0A0A0A] border-[#2a2a2a] text-gray-200 placeholder:text-gray-600 max-w-[280px]"
              />
              <p className="text-xs font-medium text-brand-primary mt-2">
                ✓ Unlocks: Cost per User breakdown
              </p>
            </div>
          </div>
        </div>

        {/* X-Preto-Environment */}
        <div className="border border-[#2a2a2a] bg-[#1a1a1a] rounded-lg p-5">
          <div className="flex items-start space-x-3 mb-3">
            <Globe className="w-6 h-6 text-brand-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-mono text-sm font-semibold text-gray-200 mb-1">
                X-Preto-Environment
              </h3>
              <p className="text-sm text-gray-400 mb-2">
                Tag the deployment environment. Helps filter out dev/test noise.
              </p>
              <Input
                value={envValue}
                onChange={(e) => setEnvValue(e.target.value)}
                placeholder="e.g., production, staging"
                className="h-8 text-sm font-mono bg-[#0A0A0A] border-[#2a2a2a] text-gray-200 placeholder:text-gray-600 max-w-[280px]"
              />
              <p className="text-xs font-medium text-brand-primary mt-2">
                ✓ Unlocks: Environment filter across all views
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Code Example — Updates live */}
      <div>
        <p className="text-sm text-gray-300 font-medium mb-1">
          Here's what it looks like in code:
        </p>
        <p className="text-xs text-gray-600 mb-3">
          Edit the values above and watch the code update in real-time.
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
        <p className="text-xs text-gray-600 italic mt-2">
          All headers are optional. Add them gradually — you can start with just X-Preto-Feature
          and add others later.
        </p>
      </div>
    </OnboardingLayout>
  );
}
