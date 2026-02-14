import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/config/api';

export default function IntegrationGuide() {
  const { toast } = useToast();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const proxyUrl = API_CONFIG.proxyURL;
  const apiKey = 'preto_sk_demo_1234567890abcdef';

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(label);
    toast({
      title: 'Copied to clipboard',
      description: `${label} copied successfully`,
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const pythonCode = `from openai import OpenAI

# Initialize with Preto proxy
client = OpenAI(
    base_url="${proxyUrl}",
    api_key="${apiKey}",  # Your Preto API key
)

# Add custom headers for tracking
response = client.chat.completions.create(
    model="gpt-4",
    messages=[{"role": "user", "content": "Hello!"}],
    extra_headers={
        "X-Preto-Feature": "chat-completion",
        "X-Preto-User-Id": "user_123",
        "X-Preto-Environment": "production"
    }
)`;

  const nodejsCode = `import OpenAI from 'openai';

// Initialize with Preto proxy
const openai = new OpenAI({
  baseURL: '${proxyUrl}',
  apiKey: '${apiKey}',  // Your Preto API key
});

// Add custom headers for tracking
const response = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: 'Hello!' }],
}, {
  headers: {
    'X-Preto-Feature': 'chat-completion',
    'X-Preto-User-Id': 'user_123',
    'X-Preto-Environment': 'production'
  }
});`;

  const curlCode = `curl ${proxyUrl}/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "X-Preto-Feature: chat-completion" \\
  -H "X-Preto-User-Id: user_123" \\
  -H "X-Preto-Environment: production" \\
  -d '{
    "model": "gpt-4",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`;

  const goCode = `package main

import (
    "context"
    openai "github.com/sashabaranov/go-openai"
)

func main() {
    config := openai.DefaultConfig("${apiKey}")
    config.BaseURL = "${proxyUrl}"
    
    client := openai.NewClientWithConfig(config)
    
    resp, err := client.CreateChatCompletion(
        context.Background(),
        openai.ChatCompletionRequest{
            Model: openai.GPT4,
            Messages: []openai.ChatCompletionMessage{
                {
                    Role:    openai.ChatMessageRoleUser,
                    Content: "Hello!",
                },
            },
        },
    )
}`;

  return (
    <AppLayout>
      <div className="p-6 space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Integration Guide</h1>
          <p className="text-gray-600 mt-1">
            Get started with Preto.ai in under 5 minutes
          </p>
        </div>

        {/* Quick Start */}
        <Card className="border-gray-200 bg-white">
          <CardHeader>
            <CardTitle>Quick Start</CardTitle>
            <CardDescription>
              Three simple steps to start tracking your AI costs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-brand-primary text-white rounded-full flex items-center justify-center font-semibold">
                1
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-2">Get Your API Key</h3>
                <p className="text-gray-600 mb-3">
                  Copy your Preto API key from the Settings → API Keys page
                </p>
                <div className="bg-gray-900 p-4 rounded-lg flex items-center justify-between">
                  <code className="text-sm text-gray-100 font-mono">{apiKey}</code>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-4"
                    onClick={() => copyToClipboard(apiKey, 'API Key')}
                  >
                    {copiedCode === 'API Key' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-brand-primary text-white rounded-full flex items-center justify-center font-semibold">
                2
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-2">Update Your Base URL</h3>
                <p className="text-gray-600 mb-3">
                  Change your OpenAI base URL to point to Preto's proxy
                </p>
                <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-600">From:</span>
                    <code className="text-sm text-gray-900 font-mono">https://api.openai.com/v1</code>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">To:</span>
                    <div className="flex items-center space-x-2">
                      <code className="text-sm text-brand-primary font-mono font-semibold">{proxyUrl}</code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(proxyUrl, 'Proxy URL')}
                      >
                        {copiedCode === 'Proxy URL' ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center space-x-2 text-sm text-green-600">
                  <Check className="w-4 h-4" />
                  <span>Added latency: &lt;50ms</span>
                </div>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 bg-brand-primary text-white rounded-full flex items-center justify-center font-semibold">
                3
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-2">Add Tracking Headers (Optional)</h3>
                <p className="text-gray-600 mb-3">
                  Tag your requests for detailed cost breakdown
                </p>
                <div className="space-y-2">
                  <div className="flex items-start space-x-3">
                    <Badge variant="outline" className="mt-0.5">X-Preto-Feature</Badge>
                    <p className="text-sm text-gray-600">Track costs by feature (e.g., "chat-completion")</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <Badge variant="outline" className="mt-0.5">X-Preto-User-Id</Badge>
                    <p className="text-sm text-gray-600">Track costs per end-user (e.g., "user_123")</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <Badge variant="outline" className="mt-0.5">X-Preto-Environment</Badge>
                    <p className="text-sm text-gray-600">Separate prod/staging/dev costs</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Code Examples */}
        <Card className="border-gray-200 bg-white">
          <CardHeader>
            <CardTitle>Code Examples</CardTitle>
            <CardDescription>
              Integration examples in popular languages
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="python" className="w-full">
              <TabsList className="bg-gray-100">
                <TabsTrigger value="python">Python</TabsTrigger>
                <TabsTrigger value="nodejs">Node.js</TabsTrigger>
                <TabsTrigger value="curl">cURL</TabsTrigger>
                <TabsTrigger value="go">Go</TabsTrigger>
              </TabsList>

              <TabsContent value="python" className="mt-4">
                <div className="relative">
                  <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm text-gray-100 font-mono">
                      <code>{pythonCode}</code>
                    </pre>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(pythonCode, 'Python code')}
                  >
                    {copiedCode === 'Python code' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="nodejs" className="mt-4">
                <div className="relative">
                  <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm text-gray-100 font-mono">
                      <code>{nodejsCode}</code>
                    </pre>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(nodejsCode, 'Node.js code')}
                  >
                    {copiedCode === 'Node.js code' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="curl" className="mt-4">
                <div className="relative">
                  <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm text-gray-100 font-mono">
                      <code>{curlCode}</code>
                    </pre>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(curlCode, 'cURL code')}
                  >
                    {copiedCode === 'cURL code' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="go" className="mt-4">
                <div className="relative">
                  <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm text-gray-100 font-mono">
                      <code>{goCode}</code>
                    </pre>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(goCode, 'Go code')}
                  >
                    {copiedCode === 'Go code' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* FAQ */}
        <Card className="border-gray-200 bg-white">
          <CardHeader>
            <CardTitle>Frequently Asked Questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Does Preto add latency to my requests?
              </h3>
              <p className="text-gray-600">
                Preto adds less than 50ms of latency on average. We use a high-performance proxy
                infrastructure to ensure minimal impact on your application's performance.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Do you store my prompts and completions?
              </h3>
              <p className="text-gray-600">
                By default, yes - this allows us to provide detailed analytics and optimization
                recommendations. However, you can disable prompt logging in Settings → Privacy.
                When disabled, we only store metadata (tokens, cost, model).
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                What happens if Preto goes down?
              </h3>
              <p className="text-gray-600">
                Our proxy has 99.9% uptime SLA. In the unlikely event of downtime, you can
                quickly switch back to OpenAI's direct endpoint by reverting the baseURL change.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Can I use Preto with Anthropic or other providers?
              </h3>
              <p className="text-gray-600">
                Anthropic support is coming soon! We're actively working on expanding to more
                providers. Join our waitlist to be notified when new providers are available.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Help */}
        <Card className="border-gray-200 bg-white">
          <CardContent className="pt-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Need Help?
              </h3>
              <p className="text-gray-600 mb-4">
                Our team is here to help you get started
              </p>
              <div className="flex justify-center space-x-3">
                <Button variant="outline" asChild>
                  <a href="https://docs.preto.ai" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Docs
                  </a>
                </Button>
                <Button variant="outline">
                  Contact Support
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
