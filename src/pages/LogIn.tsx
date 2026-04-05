import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { useAuth } from '@/contexts/AuthContext';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import AuthSplitPanel from '@/components/auth/AuthSplitPanel';
import PasswordInput from '@/components/auth/PasswordInput';

export default function LogIn() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | null>(null);
  const [accountLocked, setAccountLocked] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<Date | null>(null);
  const { signInWithUsername, signInWithOAuth, user, redirectUrl } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const ph = usePostHog();

  const expired = searchParams.get('expired') === 'true';
  const redirect = searchParams.get('redirect') || '/dashboard';

  // Store redirect URL for post-login navigation
  useEffect(() => {
    if (redirect && redirect !== '/dashboard') {
      localStorage.setItem('preto_login_redirect', redirect);
    }
  }, [redirect]);

  // Redirect if already logged in
  useEffect(() => {
    if (!user) return;

    // Deep-link redirect takes highest priority (e.g. /join/:token)
    const storedRedirect = localStorage.getItem('preto_login_redirect');
    if (storedRedirect) {
      localStorage.removeItem('preto_login_redirect');
      navigate(storedRedirect, { replace: true });
      return;
    }

    // Fall back to backend-driven redirect (onboarding status)
    if (redirectUrl) {
      navigate(redirectUrl, { replace: true });
    }
  }, [user, redirectUrl, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast({
        title: 'Missing fields',
        description: 'Please enter both email and password',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    ph?.capture(Events.LOGIN_STARTED, { method: 'email' });

    const { error } = await signInWithUsername(email, password, rememberMe);

    if (error) {
      // Check for account lockout (403 with account_locked)
      if (error.message.includes('account_locked') || error.message.includes('locked')) {
        // Try to extract locked_until timestamp from error
        try {
          const errorData = JSON.parse(error.message);
          if (errorData.locked_until) {
            setLockedUntil(new Date(errorData.locked_until));
            setAccountLocked(true);
          }
        } catch {
          // If can't parse, show generic lockout
          setAccountLocked(true);
          setLockedUntil(new Date(Date.now() + 15 * 60 * 1000)); // Default 15 min
        }
      } else {
        toast({
          title: 'Login failed',
          description: error.message || 'Invalid email or password.',
          variant: 'destructive',
        });
      }
      ph?.capture(Events.LOGIN_FAILED, { error_message: error.message });
      setPassword('');
      setLoading(false);
    } else {
      ph?.capture(Events.LOGIN_COMPLETED, { method: 'email' });
      // Success - the useEffect will handle the redirect based on onboarding status
      // Just reset loading state here
      setLoading(false);
    }
  };

  const handleOAuthLogin = (provider: 'google' | 'github') => {
    ph?.capture(Events.OAUTH_INITIATED, { provider });
    setOauthLoading(provider);

    // Store redirect URL before OAuth redirect
    if (redirect && redirect !== '/dashboard') {
      localStorage.setItem('preto_login_redirect', redirect);
    }

    // Redirect to OAuth provider
    const returnUrl = window.location.origin + '/oauth/callback';
    signInWithOAuth(provider, returnUrl);
  };

  // Account lockout countdown timer
  const [countdown, setCountdown] = useState('');
  useEffect(() => {
    if (!accountLocked || !lockedUntil) return;

    const interval = setInterval(() => {
      const now = new Date();
      const diff = lockedUntil.getTime() - now.getTime();

      if (diff <= 0) {
        setAccountLocked(false);
        setLockedUntil(null);
        clearInterval(interval);
        return;
      }

      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setCountdown(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [accountLocked, lockedUntil]);

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand */}
      <AuthSplitPanel />

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-[#F7F8FA] overflow-y-auto">
        <div className="w-full max-w-[440px] bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8">
            <h1 className="text-gray-900 text-2xl font-bold">◆ Preto.ai</h1>
          </div>

          {/* Heading */}
          <div className="mb-7">
            <h2 className="text-[1.625rem] font-semibold text-gray-900 tracking-tight">
              Welcome back
            </h2>
            <p className="text-sm text-gray-400 mt-1">Sign in to your Preto.ai account</p>
          </div>

          {/* Session Expired Banner */}
          {expired && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-gray-700">
                Your session expired. Please log in again to continue.
              </p>
            </div>
          )}

          {/* OAuth Buttons */}
          {!accountLocked && (
            <div className="space-y-2.5 mb-6">
              <Button
                type="button"
                variant="outline"
                className="w-full h-11 border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium text-sm gap-2.5"
                onClick={() => handleOAuthLogin('google')}
                disabled={oauthLoading !== null}
              >
                <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                {oauthLoading === 'google' ? 'Redirecting...' : 'Continue with Google'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full h-11 border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium text-sm gap-2.5"
                onClick={() => handleOAuthLogin('github')}
                disabled={oauthLoading !== null}
              >
                <svg className="w-4.5 h-4.5 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                {oauthLoading === 'github' ? 'Redirecting...' : 'Continue with GitHub'}
              </Button>
            </div>
          )}

          {/* Divider */}
          {!accountLocked && (
            <div className="flex items-center my-5">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="px-3 text-[0.6875rem] text-gray-400 font-medium">or</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>
          )}

          {/* Account Lockout Screen */}
          {accountLocked ? (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Account Temporarily Locked
              </h3>
              <p className="text-gray-600 mb-4">
                Too many failed login attempts. Please try again in:
              </p>
              <div className="text-3xl font-bold text-brand-primary mb-6">
                {countdown}
              </div>
              <div className="space-y-3">
                <Button
                  type="button"
                  className="w-full h-11 bg-brand-primary hover:bg-brand-primary-hover text-white"
                  onClick={() => navigate(`/forgot-password?email=${email}`)}
                >
                  Reset your password
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11"
                  onClick={() => {
                    setAccountLocked(false);
                    setLockedUntil(null);
                    setPassword('');
                  }}
                >
                  Try a different account
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="jane@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
                className="mt-1.5"
              />
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                Password
              </Label>
              <div className="mt-1.5">
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  placeholder="Enter your password"
                  showRequirements={false}
                />
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="rememberMe"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                />
                <Label
                  htmlFor="rememberMe"
                  className="text-sm text-gray-600 cursor-pointer"
                >
                  Remember me
                </Label>
              </div>
              <Link
                to={`/forgot-password${email ? `?email=${email}` : ''}`}
                className="text-sm text-brand-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-11 bg-brand-primary hover:bg-brand-primary-hover text-white text-base font-medium mt-6"
              disabled={loading || !email || !password}
            >
              {loading ? 'Logging in...' : 'Log in'}
            </Button>
          </form>

          {/* Footer Links */}
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-500">
              Don't have an account?{' '}
              <Link to="/signup" className="text-brand-primary font-medium hover:underline">
                Sign up free
              </Link>
            </p>
          </div>
          <div className="mt-3 text-center">
            <p className="text-xs text-gray-400">
              By continuing, you agree to our{' '}
              <Link to="/service" className="hover:underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/policy" className="hover:underline">
                Privacy Policy
              </Link>
            </p>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
