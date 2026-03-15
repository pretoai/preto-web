import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { Button } from '@/components/ui/button';
import { Events } from '@/lib/analytics/events';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import AuthSplitPanel from '@/components/auth/AuthSplitPanel';
import { AuthService } from '@/services/auth';
import { API_CONFIG } from '@/config/api';

export default function ForgotPassword() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();
  const ph = usePostHog();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      toast({
        title: 'Missing email',
        description: 'Please enter your email address',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      if (!API_CONFIG.useMockData) {
        await AuthService.forgotPasswordAPI(email);
      }
      ph?.capture(Events.PASSWORD_RESET_REQUESTED, { email });
      setSubmitted(true);
    } catch (error: any) {
      if (error.message?.includes('OAuth') || error.message?.includes('Google') || error.message?.includes('GitHub')) {
        toast({
          title: 'Password reset not available',
          description: 'Your account uses Google/GitHub login. No password to reset.',
        });
      } else {
        setSubmitted(true);
      }
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex">
        <AuthSplitPanel />
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
          <div className="w-full max-w-[440px] text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">Check your email</h2>
            <p className="text-gray-600 mb-6">
              If an account exists for <span className="font-medium">{email}</span>, we've sent a password reset link.
            </p>
            <Link to="/login">
              <Button className="w-full h-11 bg-brand-primary hover:bg-brand-primary-hover">Back to login</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <AuthSplitPanel />
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-[440px]">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900">Reset your password</h2>
            <p className="text-gray-600 mt-2">Enter your email and we'll send you a reset link</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="jane@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                className="mt-1.5"
              />
            </div>
            <Button type="submit" className="w-full h-11 bg-brand-primary" disabled={loading || !email}>
              {loading ? 'Sending...' : 'Send reset link'}
            </Button>
          </form>
          <div className="mt-6 text-center">
            <Link to="/login" className="text-sm text-brand-primary hover:underline">← Back to login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
