import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronDown, ChevronRight } from 'lucide-react';
import OnboardingLayout from '@/components/auth/OnboardingLayout';
import CodeBlock from '@/components/auth/CodeBlock';

export default function OnboardingConnect() {
  const navigate = useNavigate();
  const [showKeyOptions, setShowKeyOptions] = useState(false);

  // Generate or retrieve mock API key
  const getPretoApiKey = () => {
    let apiKey = localStorage.getItem('preto_api_key');
    if (!apiKey) {
      // Generate a realistic-looking API key
      const randomHex = Array.from({ length: 32 }, () => 
        Math.floor(Math.random() * 16).toString(16)
      ).join('');
      apiKey = `pk_live_${randomHex}`;
      localStorage.setItem('preto_api_key', apiKey);
    }
    return apiKey;
  };

  const pretoApiKey = getPretoApiKey();
  const proxyUrl = 'https://proxy.preto.ai/v1/openai';

  const pythonCode = `from openai import OpenAI

client = OpenAI(
    api_key="sk-your-openai-key",
    base_url="${proxyUrl}",
    default_headers={
        "X-Preto-Key": "${pretoApiKey}"
    }
)

# Use exactly as before — no other changes needed
response = client.chat.completions.create(
    model="gpt-4",
    messages=[{"role": "user", "content": "Hello!"}]
)`;

  const nodejsCode = `import OpenAI from 'openai';

const client = new OpenAI({
    apiKey: 'sk-your-openai-key',
    baseURL: '${proxyUrl}',
    defaultHeaders: {
        'X-Preto-Key': '${pretoApiKey}'
    }
});

// Use exactly as before — no other changes needed
const response = await client.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: 'Hello!' }]
});`;

  const curlCode = `curl ${proxyUrl}/chat/completions \\
  -H "Authorization: Bearer sk-your-openai-key" \\
  -H "X-Preto-Key: ${pretoApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-4",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`;

  const handleSkip = () => {
    navigate('/dashboard');
  };

  const handleContinue = () => {
    navigate('/onboarding/verify');
  };

  return (
    <OnboardingLayout
      step={1}
      footer={
        <>
          <Button variant="ghost" onClick={handleSkip}>
            Skip for now
          </Button>
          <Button onClick={handleContinue} className="bg-brand-primary hover:bg-brand-primary-hover">
            I've updated my code →
          </Button>
        </>
      }
    >
      {/* Heading */}
      <h1 className="text-2xl font-bold text-gray-900 mb-4">
        Connect your OpenAI API
      </h1>

      {/* How It Works Info Box */}
      <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4 mb-6">
        <p className="text-sm text-gray-700 mb-3">
          Preto sits between your app and OpenAI as a transparent proxy.
          We log every request, calculate costs, and find savings.
          Zero code logic changes needed.
        </p>
        <p className="text-xs font-mono text-gray-500 mb-1">
          Your app → Preto proxy → OpenAI → response back through Preto
        </p>
        <p className="text-xs text-gray-400">
          Added latency: &lt;50ms
        </p>
      </div>

      {/* Section 1: Proxy URL */}
      <div className="mb-6">
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          1. Replace your base URL
        </h3>
        <div className="bg-gray-900 p-4 rounded-lg relative">
          <div className="space-y-2">
            <div>
              <span className="text-xs font-mono text-gray-400">Before:</span>
              <p className="text-sm font-mono text-gray-400 line-through">
                https://api.openai.com/v1
              </p>
            </div>
            <div>
              <span className="text-xs font-mono text-indigo-300">After:</span>
              <p className="text-sm font-mono text-gray-100">
                {proxyUrl}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 border-none text-gray-400"
            onClick={() => navigator.clipboard.writeText(proxyUrl)}
          >
            Copy
          </Button>
        </div>
      </div>

      {/* Section 2: API Key */}
      <div className="mb-6">
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          2. Your Preto API key
        </h3>
        <div className="bg-gray-900 p-4 rounded-lg relative">
          <p className="text-sm font-mono text-gray-100 mb-3">
            {pretoApiKey}
          </p>
          <div className="flex items-start space-x-2">
            <span className="text-sm">⚠️</span>
            <p className="text-xs text-yellow-500">
              Copy this key now. For security, it won't be fully visible again.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 border-none text-gray-400"
            onClick={() => navigator.clipboard.writeText(pretoApiKey)}
          >
            Copy
          </Button>
        </div>
      </div>

      {/* Section 3: Code Example */}
      <div className="mb-6">
        <h3 className="text-base font-semibold text-gray-900 mb-3">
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

      {/* Collapsible: OpenAI Key Options */}
      <div className="border-t pt-4">
        <button
          onClick={() => setShowKeyOptions(!showKeyOptions)}
          className="flex items-center space-x-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
        >
          {showKeyOptions ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
          <span>How to pass your OpenAI key</span>
        </button>

        {showKeyOptions && (
          <div className="mt-3 pl-6 space-y-4 text-sm text-gray-600">
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-semibold text-gray-900">Pass-through (recommended)</span>
                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                  Recommended
                </span>
              </div>
              <p>
                Include your OpenAI key in each request's Authorization header.
                Most secure — your key never touches our servers.
              </p>
            </div>
            <div>
              <div className="font-semibold text-gray-900 mb-1">Store in Preto</div>
              <p className="mb-2">
                Save your OpenAI key in Settings → API Keys. Simpler code
                (no Authorization header needed) but your key is stored
                (AES-256 encrypted) on our servers.
              </p>
              <a href="/settings/keys" className="text-brand-primary hover:underline">
                Manage stored keys →
              </a>
            </div>
          </div>
        )}
      </div>
    </OnboardingLayout>
  );
}
