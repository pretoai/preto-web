import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { motion } from 'framer-motion';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import OnboardingLayout from '@/components/auth/OnboardingLayout';
import CodeBlock from '@/components/auth/CodeBlock';
import { CheckCircle, AlertCircle, Copy, Check } from 'lucide-react';
import { pulseVariants, scaleVariants } from '@/lib/animations';
import { API_CONFIG } from '@/config/api';
import { checkFirstRequest } from '@/services/realApi';

type VerificationState = 'waiting' | 'received' | 'timeout';

export default function OnboardingVerify() {
  const navigate = useNavigate();
  const ph = usePostHog();
  const [state, setState] = useState<VerificationState>('waiting');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [copiedKey, setCopiedKey] = useState(false);
  const [requestDetails, setRequestDetails] = useState({
    model: 'gpt-4',
    tokens: 1245,
    cost: 0.037,
    latency: 2340,
  });

  useEffect(() => {
    ph?.capture(Events.ONBOARDING_VERIFY_VIEWED);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll for first request every 5 seconds
  useEffect(() => {
    let isActive = true;
    let elapsedTimer: NodeJS.Timeout;
    let pollTimer: NodeJS.Timeout;
    let timeoutTimer: NodeJS.Timeout;

    // Update elapsed time every second
    elapsedTimer = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    // Poll backend every 5 seconds
    const pollForRequest = async () => {
      if (!isActive) return;

      try {
        const response = await checkFirstRequest();

        if (response.has_request && response.details) {
          ph?.capture(Events.FIRST_REQUEST_VERIFIED, { model: response.details.model });
          setState('received');
          setRequestDetails({
            model: response.details.model,
            tokens: response.details.total_tokens,
            cost: response.details.total_cost_cents / 100, // Convert cents to dollars
            latency: 0, // Backend doesn't track latency yet
          });
        } else {
          // Continue polling
          if (isActive) {
            pollTimer = setTimeout(pollForRequest, 5000);
          }
        }
      } catch (error) {
        console.error('Error polling for first request:', error);
        // Continue polling even on error
        if (isActive) {
          pollTimer = setTimeout(pollForRequest, 5000);
        }
      }
    };

    // Start polling immediately
    pollForRequest();

    // Timeout after 5 minutes
    timeoutTimer = setTimeout(() => {
      if (state === 'waiting') {
        setState('timeout');
        isActive = false;
      }
    }, 300000);

    return () => {
      isActive = false;
      clearInterval(elapsedTimer);
      clearTimeout(pollTimer);
      clearTimeout(timeoutTimer);
    };
  }, [state]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get the API key and provider from sessionStorage (set during onboarding connect step)
  const pretoApiKey = sessionStorage.getItem('onboarding_api_key') || 'YOUR_PRETO_API_KEY';
  const selectedProvider = (sessionStorage.getItem('onboarding_provider') || 'openai') as 'openai' | 'anthropic' | 'nvidia' | 'gemini';
  const BASE_PROXY_URL = API_CONFIG.proxyURL.replace(/\/openai$/, '');
  const proxyUrl = `${BASE_PROXY_URL}/${selectedProvider}`;

  const TEST_COMMANDS: Record<'openai' | 'anthropic' | 'nvidia' | 'gemini', string> = {
    openai: `curl -X POST ${proxyUrl}/chat/completions \\
  -H "Authorization: Bearer YOUR_OPENAI_KEY" \\
  -H "X-Preto-Key: ${pretoApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-4o", "messages": [{"role": "user", "content": "Hello from Preto!"}]}'`,
    anthropic: `curl -X POST ${proxyUrl}/messages \\
  -H "x-api-key: YOUR_ANTHROPIC_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "X-Preto-Key: ${pretoApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "claude-haiku-4-5-20251001", "max_tokens": 256, "messages": [{"role": "user", "content": "Hello from Preto!"}]}'`,
    nvidia: `curl -X POST ${proxyUrl}/chat/completions \\
  -H "Authorization: Bearer YOUR_NVIDIA_KEY" \\
  -H "X-Preto-Key: ${pretoApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "meta/llama-3.1-70b-instruct", "messages": [{"role": "user", "content": "Hello from Preto!"}]}'`,
    gemini: `curl -X POST ${BASE_PROXY_URL}/gemini/models/gemini-2.5-flash:generateContent \\
  -H "x-goog-api-key: YOUR_GEMINI_KEY" \\
  -H "X-Preto-Key: ${pretoApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"contents": [{"parts": [{"text": "Hello from Preto!"}]}]}'`,
  };

  const testCommand = TEST_COMMANDS[selectedProvider];

  const handleBack = () => {
    navigate('/onboarding/connect');
  };

  const handleContinue = () => {
    navigate('/onboarding/tags');
  };

  const handleSkip = () => {
    navigate('/onboarding/tags');
  };

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(pretoApiKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <OnboardingLayout
      step={2}
      footer={
        <>
          <Button variant="ghost" onClick={handleBack} className="text-gray-400 hover:text-white">
            ← Back
          </Button>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={handleSkip}
              className="text-gray-500 hover:text-gray-300"
            >
              Skip — I'll verify later
            </Button>
            <Button
              onClick={handleContinue}
              disabled={state !== 'received'}
              className="bg-brand-primary hover:bg-brand-primary-hover text-[#0A0A0A] font-semibold disabled:opacity-40"
            >
              Continue →
            </Button>
          </div>
        </>
      }
    >
      {/* Heading */}
      <h1 className="text-2xl font-bold text-white mb-2">
        Verify your connection
      </h1>
      <p className="text-sm text-gray-400 mb-6">
        Send a request through the proxy to confirm everything's working.
      </p>

      {/* API Key Display */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-2">
          Your Preto API key
        </h3>
        <div className="bg-gray-900 p-4 rounded-lg relative">
          <p className="text-sm font-mono text-gray-100 break-all pr-20">
            {pretoApiKey}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="absolute top-2 right-2 bg-white/10 hover:bg-white/30 border-white/20 text-gray-300 hover:text-white transition-colors"
            onClick={handleCopyKey}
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

      {/* Status Area */}
      <div className="mb-6">
        {state === 'waiting' && (
          <div className="bg-[#1a1a1a] border border-dashed border-[#2a2a2a] rounded-xl p-10 text-center min-h-[160px] flex flex-col items-center justify-center">
            <motion.div
              className="w-3 h-3 bg-brand-primary rounded-full mb-4"
              variants={pulseVariants}
              initial="initial"
              animate="pulse"
            />
            <p className="text-sm text-gray-500">
              Listening for your first request...
            </p>
            {elapsedTime > 30 && (
              <p className="text-xs text-gray-600 mt-2">
                Waiting for {formatTime(elapsedTime)}...
              </p>
            )}
          </div>
        )}

        {state === 'received' && (
          <motion.div
            className="bg-brand-primary/10 border border-brand-primary/30 rounded-xl p-6"
            variants={scaleVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="flex items-center space-x-2 mb-2">
              <CheckCircle className="w-6 h-6 text-brand-primary" />
              <h3 className="text-base font-semibold text-brand-primary">
                Connection verified!
              </h3>
            </div>
            <p className="text-sm text-gray-300 mb-4">
              Your first request was successfully proxied through Preto.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-gray-500">Model</p>
                <p className="text-sm font-medium text-white">
                  {requestDetails.model}
                </p>
              </div>
              {requestDetails.tokens > 0 && (
                <div>
                  <p className="text-xs text-gray-500">Tokens</p>
                  <p className="text-sm font-medium text-white">
                    {requestDetails.tokens.toLocaleString()}
                  </p>
                </div>
              )}
              {requestDetails.cost > 0 && (
                <div>
                  <p className="text-xs text-gray-500">Cost</p>
                  <p className="text-sm font-medium text-white font-mono">
                    ${requestDetails.cost.toFixed(4)}
                  </p>
                </div>
              )}
              {requestDetails.latency > 0 && (
                <div>
                  <p className="text-xs text-gray-500">Latency</p>
                  <p className="text-sm font-medium text-white">
                    {requestDetails.latency}ms
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {state === 'timeout' && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-6">
            <div className="flex items-center space-x-2 mb-3">
              <AlertCircle className="w-6 h-6 text-amber-400" />
              <h3 className="text-base font-semibold text-white">
                Haven't received a request yet
              </h3>
            </div>
            <div className="text-sm text-gray-400 space-y-1 mb-4">
              <p className="font-medium text-gray-300">Common issues:</p>
              <p>• Did you update the base URL to proxy.preto.ai?</p>
              <p>• Is the X-Preto-Key header included in your request?</p>
              <p>• Check your terminal for connection errors.</p>
              <p>• Make sure your OpenAI key is valid.</p>
            </div>
            <div className="flex space-x-3">
              <Button size="sm" variant="ghost" className="text-gray-400 hover:text-white">
                Try the test command below ↓
              </Button>
              <Button size="sm" variant="ghost" className="text-brand-primary hover:text-brand-primary">
                View troubleshooting docs →
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Test Command */}
      <div>
        <p className="text-sm text-gray-400 mb-3">
          Or send a quick test from your terminal:
        </p>
        <CodeBlock code={testCommand} language="bash" />
      </div>
    </OnboardingLayout>
  );
}
