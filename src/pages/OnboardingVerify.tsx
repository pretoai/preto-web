import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import OnboardingLayout from '@/components/auth/OnboardingLayout';
import CodeBlock from '@/components/auth/CodeBlock';
import { CheckCircle, AlertCircle } from 'lucide-react';
import { pulseVariants, scaleVariants } from '@/lib/animations';

type VerificationState = 'waiting' | 'received' | 'timeout';

export default function OnboardingVerify() {
  const navigate = useNavigate();
  const [state, setState] = useState<VerificationState>('waiting');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [requestDetails, setRequestDetails] = useState({
    model: 'gpt-4',
    tokens: 1245,
    cost: 0.037,
    latency: 2340,
  });

  // Simulate polling for first request
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    // Simulate request received after 3 seconds (for demo)
    const demoTimeout = setTimeout(() => {
      setState('received');
      // Generate realistic mock data
      const models = ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'];
      const randomModel = models[Math.floor(Math.random() * models.length)];
      const randomTokens = Math.floor(Math.random() * 2000) + 500;
      const costPerToken = randomModel === 'gpt-4' ? 0.00003 : randomModel === 'gpt-4-turbo' ? 0.00002 : 0.000002;
      
      setRequestDetails({
        model: randomModel,
        tokens: randomTokens,
        cost: randomTokens * costPerToken,
        latency: Math.floor(Math.random() * 3000) + 1000,
      });
    }, 3000);

    // Timeout after 5 minutes
    const timeoutTimer = setTimeout(() => {
      if (state === 'waiting') {
        setState('timeout');
      }
    }, 300000);

    return () => {
      clearInterval(timer);
      clearTimeout(demoTimeout);
      clearTimeout(timeoutTimer);
    };
  }, [state]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get the API key from localStorage
  const pretoApiKey = localStorage.getItem('preto_api_key') || 'pk_live_...';

  const testCommand = `curl -X POST https://proxy.preto.ai/v1/openai/chat/completions \\
  -H "Authorization: Bearer YOUR_OPENAI_KEY" \\
  -H "X-Preto-Key: ${pretoApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-4", "messages": [{"role": "user", "content": "Hello from Preto!"}]}'`;

  const handleBack = () => {
    navigate('/onboarding/connect');
  };

  const handleContinue = () => {
    navigate('/onboarding/tags');
  };

  const handleSkip = () => {
    navigate('/onboarding/tags');
  };

  return (
    <OnboardingLayout
      step={2}
      footer={
        <>
          <Button variant="ghost" onClick={handleBack}>
            ← Back
          </Button>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={handleSkip}
              className="text-gray-500"
            >
              Skip — I'll verify later
            </Button>
            <Button
              onClick={handleContinue}
              disabled={state !== 'received'}
              className="bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-50"
            >
              Continue →
            </Button>
          </div>
        </>
      }
    >
      {/* Heading */}
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        Verify your connection
      </h1>
      <p className="text-sm text-gray-500 mb-6">
        Send a request through the proxy to confirm everything's working.
      </p>

      {/* Status Area */}
      <div className="mb-6">
        {state === 'waiting' && (
          <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-10 text-center min-h-[160px] flex flex-col items-center justify-center">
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
              <p className="text-xs text-gray-400 mt-2">
                Waiting for {formatTime(elapsedTime)}...
              </p>
            )}
          </div>
        )}

        {state === 'received' && (
          <motion.div
            className="bg-green-50 border-2 border-green-500 rounded-xl p-6"
            variants={scaleVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <h3 className="text-base font-semibold text-green-700">
                Request received!
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-gray-500">Model</p>
                <p className="text-sm font-medium text-gray-900">
                  {requestDetails.model}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Tokens</p>
                <p className="text-sm font-medium text-gray-900">
                  {requestDetails.tokens.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Cost</p>
                <p className="text-sm font-medium text-gray-900 font-mono">
                  ${requestDetails.cost.toFixed(3)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Latency</p>
                <p className="text-sm font-medium text-gray-900">
                  {requestDetails.latency}ms
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {state === 'timeout' && (
          <div className="bg-yellow-50 border-2 border-yellow-500 rounded-xl p-6">
            <div className="flex items-center space-x-2 mb-3">
              <AlertCircle className="w-6 h-6 text-yellow-600" />
              <h3 className="text-base font-semibold text-gray-900">
                Haven't received a request yet
              </h3>
            </div>
            <div className="text-sm text-gray-700 space-y-1 mb-4">
              <p className="font-medium">Common issues:</p>
              <p>• Did you update the base URL to proxy.preto.ai?</p>
              <p>• Is the X-Preto-Key header included in your request?</p>
              <p>• Check your terminal for connection errors.</p>
              <p>• Make sure your OpenAI key is valid.</p>
            </div>
            <div className="flex space-x-3">
              <Button size="sm" variant="ghost">
                Try the test command below ↓
              </Button>
              <Button size="sm" variant="ghost" className="text-brand-primary">
                View troubleshooting docs →
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Test Command */}
      <div>
        <p className="text-sm text-gray-600 mb-3">
          Or send a quick test from your terminal:
        </p>
        <CodeBlock code={testCommand} language="bash" />
      </div>
    </OnboardingLayout>
  );
}
