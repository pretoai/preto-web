import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Button } from '@/components/ui/button';
import { Events } from '@/lib/analytics/events';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronDown, ChevronRight, Copy, Check, Loader2, Server, Terminal, Layers, CheckCircle2 } from 'lucide-react';
import { toast } from '@/lib/toast';
import { API_CONFIG } from '@/config/api';
import OnboardingLayout from '@/components/auth/OnboardingLayout';
import CodeBlock from '@/components/auth/CodeBlock';
import { createApiKey, getDeveloperProfile } from '@/services/realApi';

type OnboardingMode = 'app' | 'developer' | 'both';

type Provider = 'openai' | 'anthropic' | 'nvidia' | 'gemini';

const PROVIDERS: { id: Provider; label: string; originalUrl: string; keyPlaceholder: string }[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    originalUrl: 'https://api.openai.com/v1',
    keyPlaceholder: 'sk-your-openai-key',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    originalUrl: 'https://api.anthropic.com',
    keyPlaceholder: 'sk-ant-your-anthropic-key',
  },
  {
    id: 'nvidia',
    label: 'Nvidia',
    originalUrl: 'https://integrate.api.nvidia.com/v1',
    keyPlaceholder: 'nvapi-your-nvidia-key',
  },
  {
    id: 'gemini',
    label: 'Gemini',
    originalUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyPlaceholder: 'AIza-your-gemini-key',
  },
];

const BASE_PROXY_URL = API_CONFIG.proxyURL.replace(/\/openai$/, '');

export default function OnboardingConnect() {
  const navigate = useNavigate();
  const ph = usePostHog();
  const [onboardingMode, setOnboardingMode] = useState<OnboardingMode | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<Provider>('openai');
  const [showKeyOptions, setShowKeyOptions] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [pretoApiKey, setPretoApiKey] = useState<string | null>(null);
  const [isLoadingKey, setIsLoadingKey] = useState(true);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [isCreatingKey, setIsCreatingKey] = useState(false);
  const [daemonConnected, setDaemonConnected] = useState(false);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const provider = PROVIDERS.find(p => p.id === selectedProvider)!;
  const proxyUrl = `${BASE_PROXY_URL}/${selectedProvider}`;

  useEffect(() => {
    ph?.capture(Events.ONBOARDING_CONNECT_VIEWED);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch or create real Preto API key from backend
  useEffect(() => {
    const fetchOrCreateKey = async () => {
      try {
        setIsLoadingKey(true);
        setKeyError(null);

        // Check if there's a stored key from this session
        const sessionKey = sessionStorage.getItem('onboarding_api_key');
        if (sessionKey && sessionKey !== 'undefined' && sessionKey !== 'null') {
          console.log('Found valid session key:', sessionKey);
          setPretoApiKey(sessionKey);
          return;
        } else if (sessionKey) {
          console.log('Clearing invalid session key:', sessionKey);
          sessionStorage.removeItem('onboarding_api_key');
        }

        // Always create a fresh key for onboarding
        console.log('Creating new onboarding key...');
        const newKey = await createApiKey('Onboarding Key');
        console.log('New key created:', newKey);

        if (newKey && newKey.api_key) {
          setPretoApiKey(newKey.api_key);
          sessionStorage.setItem('onboarding_api_key', newKey.api_key);
          ph?.capture(Events.API_KEY_GENERATED, { context: 'onboarding' });
          toast.success('Preto API key created!');
        } else {
          console.error('Invalid key response:', newKey);
          setKeyError('Failed to create API key. Please try again.');
        }

      } catch (error) {
        console.error('Error creating API key:', error);
        setKeyError('Failed to load API key. Please refresh the page.');
        toast.error('Failed to load API key');
      } finally {
        setIsLoadingKey(false);
      }
    };

    fetchOrCreateKey();
  }, []);

  const apiKeyPlaceholder = pretoApiKey || 'YOUR_PRETO_API_KEY';

  const codeExamples: Record<Provider, { python: string; nodejs: string; curl: string }> = {
    openai: {
      python: `from openai import OpenAI

client = OpenAI(
    api_key="${provider.keyPlaceholder}",
    base_url="${proxyUrl}",
    default_headers={
        "X-Preto-Key": "${apiKeyPlaceholder}"
    }
)

# Use exactly as before — no other changes needed
response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Hello!"}]
)`,
      nodejs: `import OpenAI from 'openai';

const client = new OpenAI({
    apiKey: '${provider.keyPlaceholder}',
    baseURL: '${proxyUrl}',
    defaultHeaders: { 'X-Preto-Key': '${apiKeyPlaceholder}' }
});

const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: 'Hello!' }]
});`,
      curl: `curl ${proxyUrl}/chat/completions \\
  -H "Authorization: Bearer ${provider.keyPlaceholder}" \\
  -H "X-Preto-Key: ${apiKeyPlaceholder}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-4o", "messages": [{"role": "user", "content": "Hello!"}]}'`,
    },
    anthropic: {
      python: `import anthropic

client = anthropic.Anthropic(
    api_key="${provider.keyPlaceholder}",
    base_url="${proxyUrl}",
    default_headers={
        "X-Preto-Key": "${apiKeyPlaceholder}"
    }
)

# Use exactly as before — no other changes needed
message = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello!"}]
)`,
      nodejs: `import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
    apiKey: '${provider.keyPlaceholder}',
    baseURL: '${proxyUrl}',
    defaultHeaders: { 'X-Preto-Key': '${apiKeyPlaceholder}' }
});

const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: 'Hello!' }]
});`,
      curl: `curl ${proxyUrl}/v1/messages \\
  -H "x-api-key: ${provider.keyPlaceholder}" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "X-Preto-Key: ${apiKeyPlaceholder}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "claude-sonnet-4-6", "max_tokens": 1024, "messages": [{"role": "user", "content": "Hello!"}]}'`,
    },
    nvidia: {
      python: `from openai import OpenAI

client = OpenAI(
    api_key="${provider.keyPlaceholder}",
    base_url="${proxyUrl}",
    default_headers={
        "X-Preto-Key": "${apiKeyPlaceholder}"
    }
)

# Use exactly as before — no other changes needed
response = client.chat.completions.create(
    model="meta/llama-3.1-70b-instruct",
    messages=[{"role": "user", "content": "Hello!"}]
)`,
      nodejs: `import OpenAI from 'openai';

const client = new OpenAI({
    apiKey: '${provider.keyPlaceholder}',
    baseURL: '${proxyUrl}',
    defaultHeaders: { 'X-Preto-Key': '${apiKeyPlaceholder}' }
});

const response = await client.chat.completions.create({
    model: 'meta/llama-3.1-70b-instruct',
    messages: [{ role: 'user', content: 'Hello!' }]
});`,
      curl: `curl ${proxyUrl}/chat/completions \\
  -H "Authorization: Bearer ${provider.keyPlaceholder}" \\
  -H "X-Preto-Key: ${apiKeyPlaceholder}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "meta/llama-3.1-70b-instruct", "messages": [{"role": "user", "content": "Hello!"}]}'`,
    },
    gemini: {
      python: `from openai import OpenAI

# Use OpenAI SDK with Gemini's OpenAI-compatible endpoint
client = OpenAI(
    api_key="${provider.keyPlaceholder}",
    base_url="${BASE_PROXY_URL}/gemini-openai",
    default_headers={
        "X-Preto-Key": "${apiKeyPlaceholder}"
    }
)

response = client.chat.completions.create(
    model="gemini-2.5-flash",
    messages=[{"role": "user", "content": "Hello!"}]
)`,
      nodejs: `import OpenAI from 'openai';

// Use OpenAI SDK with Gemini's OpenAI-compatible endpoint
const client = new OpenAI({
    apiKey: '${provider.keyPlaceholder}',
    baseURL: '${BASE_PROXY_URL}/gemini-openai',
    defaultHeaders: { 'X-Preto-Key': '${apiKeyPlaceholder}' }
});

const response = await client.chat.completions.create({
    model: 'gemini-2.5-flash',
    messages: [{ role: 'user', content: 'Hello!' }]
});`,
      curl: `curl ${BASE_PROXY_URL}/gemini/models/gemini-2.5-flash:generateContent \\
  -H "x-goog-api-key: ${provider.keyPlaceholder}" \\
  -H "X-Preto-Key: ${apiKeyPlaceholder}" \\
  -H "Content-Type: application/json" \\
  -d '{"contents": [{"parts": [{"text": "Hello!"}]}]}'`,
    },
  };

  const { python: pythonCode, nodejs: nodejsCode, curl: curlCode } = codeExamples[selectedProvider];

  const handleSkip = () => {
    navigate('/dashboard');
  };

  const handleContinue = () => {
    if (onboardingMode === 'developer') {
      sessionStorage.setItem('onboarding_mode', 'developer');
      navigate('/dashboard');
      return;
    }
    sessionStorage.setItem('onboarding_provider', selectedProvider);
    navigate('/onboarding/verify');
  };

  const handleModeSelect = (mode: OnboardingMode) => {
    setOnboardingMode(mode);
    sessionStorage.setItem('onboarding_mode', mode);

    if (mode === 'developer' || mode === 'both') {
      // Start polling for daemon first heartbeat
      const poll = async () => {
        try {
          const profile = await getDeveloperProfile();
          if (profile?.last_daemon_heartbeat_at) {
            setDaemonConnected(true);
            return;
          }
        } catch {
          // ignore, keep polling
        }
        pollRef.current = setTimeout(poll, 5000);
      };
      poll();
    }
  };

  useEffect(() => {
    return () => {
      if (pollRef.current) clearTimeout(pollRef.current);
    };
  }, []);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(proxyUrl);
      setCopiedUrl(true);
      ph?.capture(Events.PROXY_URL_COPIED, { provider: selectedProvider });
      toast.success('Copied to clipboard!');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch (err) {
      toast.error('Failed to copy. Please try again.');
    }
  };

  const handleCopyKey = async () => {
    if (!pretoApiKey) {
      toast.error('No API key to copy');
      return;
    }

    try {
      await navigator.clipboard.writeText(pretoApiKey);
      setCopiedKey(true);
      toast.success('API key copied to clipboard!');
      setTimeout(() => setCopiedKey(false), 2000);
    } catch (err) {
      toast.error('Failed to copy. Please try again.');
    }
  };

  const handleCreateNewKey = async () => {
    try {
      setIsCreatingKey(true);
      const newKey = await createApiKey('Onboarding Key');
      setPretoApiKey(newKey.api_key);
      sessionStorage.setItem('onboarding_api_key', newKey.api_key);
      setKeyError(null);
      toast.success('New API key created!');
    } catch (error) {
      console.error('Error creating API key:', error);
      toast.error('Failed to create API key');
    } finally {
      setIsCreatingKey(false);
    }
  };

  return (
    <OnboardingLayout
      step={1}
      footer={
        <>
          <Button variant="ghost" onClick={handleSkip} className="text-gray-400 hover:text-white">
            Skip for now
          </Button>
          <Button onClick={handleContinue} className="bg-brand-primary hover:bg-brand-primary-hover text-[#0A0A0A] font-semibold">
            Next: Verify Connection →
          </Button>
        </>
      }
    >
      {/* Mode Selector — shown first if not yet chosen */}
      {onboardingMode === null && (
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">How do you use AI?</h1>
          <p className="text-sm text-gray-400 mb-6">
            Choose how you want to connect Preto to your workflow.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {([
              {
                mode: 'developer',
                icon: Terminal,
                title: 'AI coding tools',
                description: 'You use AI coding tools like Claude Code, Codex, or Aider. Install the preto daemon to track your usage.',
              },
              {
                mode: 'app',
                icon: Server,
                title: 'AI-powered apps',
                description: "You're building an app that calls LLM APIs (OpenAI, Anthropic, etc.). Route traffic through the Preto proxy.",
              },
              {
                mode: 'both',
                icon: Layers,
                title: 'I do both',
                description: 'You build AI apps and use AI coding tools. Set up both the proxy and the daemon.',
              },
            ] as const).map(({ mode, icon: Icon, title, description }) => (
              <button
                key={mode}
                onClick={() => handleModeSelect(mode)}
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleModeSelect(mode); } }}
                className="flex flex-col items-start gap-3 rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] p-5 text-left cursor-pointer transition-colors duration-150 hover:border-brand-primary hover:bg-brand-primary/5 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 focus:ring-offset-[#111111]"
              >
                <Icon className="w-6 h-6 text-brand-primary" />
                <div>
                  <div className="font-semibold text-white">{title}</div>
                  <div className="text-sm text-gray-500 mt-1">{description}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Developer mode install instructions */}
      {(onboardingMode === 'developer' || onboardingMode === 'both') && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={() => setOnboardingMode(null)}
              className="text-sm text-gray-500 hover:text-white transition-colors"
            >
              ← Back
            </button>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Install the preto daemon</h1>
          <p className="text-sm text-gray-400 mb-6">
            The daemon runs in the background, reads your AI coding tool logs, and sends usage
            telemetry to Preto. No code changes needed.
          </p>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-2">1. Install</h3>
              <CodeBlock code="pip install preto" language="bash" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-2">
                2. Initialise (connects your API key and imports history)
              </h3>
              <CodeBlock code="preto init" language="bash" />

              {/* API key display — shown inline so users can paste when preto init prompts */}
              <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
                <p className="text-xs font-medium text-amber-400 mb-2">
                  When prompted, paste your Preto API key:
                </p>
                {isLoadingKey ? (
                  <div className="flex items-center gap-2 text-sm text-amber-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                    Loading your API key…
                  </div>
                ) : keyError ? (
                  <div className="space-y-2">
                    <p className="text-sm text-red-400">{keyError}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
                      onClick={handleCreateNewKey}
                      disabled={isCreatingKey}
                    >
                      {isCreatingKey ? (
                        <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />Creating…</>
                      ) : (
                        'Retry'
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <code className="flex-1 truncate rounded bg-[#1a1a1a] px-3 py-1.5 text-sm font-mono text-gray-100 border border-[#2a2a2a] select-all">
                      {pretoApiKey ?? '—'}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
                      onClick={handleCopyKey}
                      disabled={!pretoApiKey}
                    >
                      {copiedKey ? (
                        <><Check className="mr-1.5 h-3.5 w-3.5" />Copied!</>
                      ) : (
                        <><Copy className="mr-1.5 h-3.5 w-3.5" />Copy</>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-2">3. Start the daemon</h3>
              <CodeBlock code="preto start" language="bash" />
            </div>
            <div className="bg-[#0d1f2d] border border-blue-500/20 rounded-lg p-4 text-sm text-blue-300">
              <strong>Cursor users:</strong> Connect via the Preto proxy instead — change your
              Cursor base URL to <code className="font-mono text-blue-200">proxy.preto.ai</code> in settings.
            </div>

            {/* Daemon connection polling feedback */}
            {daemonConnected ? (
              <div className="flex items-center gap-2 rounded-lg border border-brand-primary/30 bg-brand-primary/10 px-4 py-3 text-sm text-brand-primary">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Daemon connected! Your first data is being processed.
                <Button
                  size="sm"
                  className="ml-auto bg-brand-primary hover:bg-brand-primary-hover text-[#0A0A0A] font-semibold"
                  onClick={() => navigate('/developer')}
                >
                  Go to Dashboard →
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] px-4 py-3 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                Waiting for first connection…
              </div>
            )}
          </div>
        </div>
      )}

      {/* Heading for app mode */}
      {onboardingMode === 'app' && (
        <>
          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={() => setOnboardingMode(null)}
              className="text-sm text-gray-500 hover:text-white transition-colors"
            >
              ← Back
            </button>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">
            Connect your {provider.label} API
          </h1>
        </>
      )}

      {/* Provider Selector — only shown in app mode */}
      {onboardingMode === 'app' && (<>
      <div className="flex gap-2 mb-6">
        {PROVIDERS.map(p => (
          <button
            key={p.id}
            onClick={() => setSelectedProvider(p.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              selectedProvider === p.id
                ? 'bg-brand-primary text-[#0A0A0A] border-brand-primary font-semibold'
                : 'bg-[#1a1a1a] text-gray-400 border-[#2a2a2a] hover:border-gray-500 hover:text-gray-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* How It Works Info Box — Prominent callout */}
      <div className="bg-brand-primary/5 border border-brand-primary/20 rounded-xl p-5 mb-6">
        <p className="text-sm text-gray-300 mb-3">
          Preto sits between your app and {provider.label} as a transparent proxy.
          We log every request, calculate costs, and find savings.
          <span className="font-semibold text-white"> Zero code logic changes needed.</span>
        </p>
        <div className="flex items-center gap-6 text-xs text-gray-500">
          <span className="font-mono bg-[#1a1a1a] px-2 py-1 rounded border border-[#2a2a2a]">
            Your app → Preto proxy → {provider.label} → response back through Preto
          </span>
          <span className="text-gray-600 whitespace-nowrap">Latency: &lt;50ms</span>
        </div>
      </div>

      {/* Section 1: Proxy URL */}
      <div className="mb-6">
        <h3 className="text-base font-semibold text-gray-200 mb-3">
          1. Replace your base URL
        </h3>
        <div className="bg-gray-900 p-4 rounded-lg relative">
          <div className="space-y-2">
            <div>
              <span className="text-xs font-mono text-gray-400">Before:</span>
              <p className="text-sm font-mono text-gray-500 line-through">
                {provider.originalUrl}
              </p>
            </div>
            <div className="bg-green-500/10 border-l-2 border-green-400 pl-3 py-1 -ml-1 rounded-r">
              <span className="text-xs font-mono text-green-400">After:</span>
              <p className="text-sm font-mono text-green-300 font-medium">
                {proxyUrl}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="absolute top-2 right-2 bg-white/10 hover:bg-white/30 border-white/20 text-gray-300 hover:text-white transition-colors"
            onClick={handleCopyUrl}
          >
            {copiedUrl ? (
              <>
                <Check className="w-4 h-4 mr-1" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-1" />
                Copy
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Section 2: API Key */}
      <div className="mb-6">
        <h3 className="text-base font-semibold text-gray-200 mb-3">
          2. Your Preto API key
        </h3>
        <div className="bg-gray-900 p-4 rounded-lg relative">
          {isLoadingKey ? (
            <div className="flex items-center space-x-2 text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <p className="text-sm">Loading API key...</p>
            </div>
          ) : keyError ? (
            <div className="space-y-3">
              <div className="text-sm text-yellow-400">
                {keyError}
              </div>
              <Button
                size="sm"
                variant="outline"
                className="bg-white/10 hover:bg-white/30 border-white/20 text-gray-300 hover:text-white"
                onClick={handleCreateNewKey}
                disabled={isCreatingKey}
              >
                {isCreatingKey ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create New Key'
                )}
              </Button>
            </div>
          ) : (
            <>
              <p className="text-sm font-mono text-gray-100 mb-3 break-all">
                {pretoApiKey || 'No API key available'}
              </p>
              <div className="flex items-start space-x-2">
                <span className="text-sm">⚠️</span>
                <p className="text-xs text-yellow-500">
                  {pretoApiKey?.includes('*')
                    ? 'This is a masked key. The full key was shown only once during creation.'
                    : 'Copy this key now. For security, it won\'t be fully visible again.'
                  }
                </p>
              </div>
            </>
          )}
          <Button
            size="sm"
            variant="outline"
            className="absolute top-2 right-2 bg-white/10 hover:bg-white/30 border-white/20 text-gray-300 hover:text-white transition-colors"
            onClick={handleCopyKey}
            disabled={isLoadingKey || !pretoApiKey}
          >
            {copiedKey ? (
              <>
                <Check className="w-4 h-4 mr-1" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-1" />
                Copy
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Section 3: Code Example */}
      <div className="mb-6">
        <h3 className="text-base font-semibold text-gray-200 mb-3">
          3. Integration example
        </h3>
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
      </div>

      {/* Collapsible: Provider Key Options */}
      <div className="border-t border-[#2a2a2a] pt-4">
        <button
          onClick={() => setShowKeyOptions(!showKeyOptions)}
          className="flex items-center space-x-2 text-sm font-medium text-gray-500 hover:text-gray-200 transition-colors"
        >
          {showKeyOptions ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
          <span>How to pass your {provider.label} key</span>
        </button>

        {showKeyOptions && (
          <div className="mt-3 pl-6 space-y-4 text-sm text-gray-400">
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-semibold text-gray-200">Pass-through (recommended)</span>
                <span className="px-2 py-0.5 bg-brand-primary/20 text-brand-primary text-xs rounded-full">
                  Recommended
                </span>
              </div>
              <p>
                Include your {provider.label} key in each request's{' '}
                {selectedProvider === 'anthropic' ? 'x-api-key header' : selectedProvider === 'gemini' ? 'x-goog-api-key header' : 'Authorization header'}.
                Most secure — your key never touches our servers.
              </p>
            </div>
            <div>
              <div className="font-semibold text-gray-200 mb-1">Store in Preto</div>
              <p className="mb-2">
                Save your {provider.label} key in Settings → API Keys. Simpler code
                (no auth header needed) but your key is stored
                (AES-256 encrypted) on our servers.
              </p>
              <a href="/settings/keys" className="text-brand-primary hover:underline">
                Manage stored keys →
              </a>
            </div>
          </div>
        )}
      </div>
      </>)}
    </OnboardingLayout>
  );
}
