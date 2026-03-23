import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { useAuth } from '@/contexts/AuthContext';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/lib/toast';
import AuthSplitPanel from '@/components/auth/AuthSplitPanel';
import PasswordInput from '@/components/auth/PasswordInput';
import { Check, Loader2 } from 'lucide-react';

export default function SignUp() {
  const [searchParams] = useSearchParams();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordValid, setPasswordValid] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [nameError, setNameError] = useState('');
  const { signUpWithUsername, signInWithOAuth, user, redirectUrl } = useAuth();
  const navigate = useNavigate();
  const ph = usePostHog();

  // Track page view
  useEffect(() => {
    ph?.capture(Events.SIGNUP_STARTED);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Redirect if already logged in
  useEffect(() => {
    if (user && redirectUrl) {
      // Use redirect URL from backend (based on onboarding status)
      navigate(redirectUrl, { replace: true });
    }
  }, [user, redirectUrl, navigate]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailBlur = () => {
    if (email && !validateEmail(email)) {
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  const handleNameBlur = () => {
    if (fullName && fullName.length < 2) {
      setNameError('Name must be at least 2 characters');
    } else if (fullName.length > 100) {
      setNameError('Name is too long');
    } else {
      setNameError('');
    }
  };

  const isFormValid = () => {
    return (
      fullName.length >= 2 &&
      validateEmail(email) &&
      passwordValid &&
      !loading
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Final validation
    if (!fullName || fullName.length < 2) {
      setNameError('Full name is required');
      return;
    }
    if (!email) {
      setEmailError('Email address is required');
      return;
    }
    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }
    if (!passwordValid) {
      toast.error('Please meet all password requirements');
      return;
    }

    setLoading(true);
    ph?.capture(Events.SIGNUP_STARTED, { method: 'email' });

    const { error } = await signUpWithUsername(email, password, fullName, companyName);

    if (error) {
      setLoading(false);
      ph?.capture(Events.SIGNUP_FAILED, { error_message: error.message });

      // Get error details - check both .data and .details for compatibility
      const errorData = (error as any);
      const statusCode = errorData.statusCode || errorData.status || 500;
      const responseData = errorData.data || errorData.details || {};

      let toastShown = false;

      // Handle 4xx validation errors from backend (400, 422, etc.)
      if (statusCode >= 400 && statusCode < 500 && responseData.detail) {
        if (Array.isArray(responseData.detail)) {
          // FastAPI validation error format (array of field errors)
          const firstError = responseData.detail[0];
          const fieldName = firstError.loc?.[firstError.loc.length - 1] || 'field';
          const message = firstError.msg || error.message;

          toast.error(`${fieldName}: ${message}`);
          toastShown = true;

          // Show additional errors if multiple
          if (responseData.detail.length > 1) {
            responseData.detail.slice(1, 3).forEach((err: any, index: number) => {
              const field = err.loc?.[err.loc.length - 1] || 'field';
              setTimeout(() => toast.error(`${field}: ${err.msg}`), (index + 1) * 200);
            });
          }
        } else if (typeof responseData.detail === 'string') {
          // FastAPI validation error format (string message)
          toast.error(responseData.detail);
          toastShown = true;
        }
      } else if (error.message.includes('already registered') || error.message.includes('already exists')) {
        setEmailError('This email is already registered.');
        toast.error('This email is already registered. Try logging in instead.');
        toastShown = true;
      }

      // Fallback - always show SOMETHING
      if (!toastShown) {
        toast.error(error.message || 'Signup failed. Please try again.');
      }
    } else {
      ph?.capture(Events.SIGNUP_COMPLETED, { method: 'email' });
      // Success - the useEffect will handle the redirect based on onboarding status
      // Just reset loading state here
      setLoading(false);
    }
  };

  const handleOAuthSignup = (provider: 'google' | 'github') => {
    ph?.capture(Events.OAUTH_INITIATED, { provider });
    const returnUrl = window.location.origin + '/oauth/callback';
    signInWithOAuth(provider, returnUrl);
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Left Panel - Brand (hidden on mobile) */}
      <AuthSplitPanel />

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-[#F7F8FA] overflow-y-auto min-h-dvh lg:min-h-0">
        <div className="w-full max-w-[440px] bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8">
            <h1 className="text-gray-900 text-2xl font-bold">Preto.ai</h1>
          </div>

          {/* Heading */}
          <div className="mb-7">
            <h2 className="text-[1.625rem] font-semibold text-gray-900 tracking-tight mb-1.5">
              Create your account
            </h2>
            <p className="text-sm text-gray-500">
              Free forever for up to 10K requests/month
            </p>
          </div>

          {/* OAuth Buttons */}
          <div className="space-y-2.5 mb-6" role="group" aria-label="Sign up with a social account">
            <Button
              type="button"
              variant="outline"
              className="w-full h-11 border-gray-200 bg-white hover:bg-gray-50 active:scale-[0.98] text-gray-700 font-medium text-sm gap-2.5 transition-all"
              onClick={() => handleOAuthSignup('google')}
            >
              <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full h-11 border-gray-200 bg-white hover:bg-gray-50 active:scale-[0.98] text-gray-700 font-medium text-sm gap-2.5 transition-all"
              onClick={() => handleOAuthSignup('github')}
            >
              <svg className="w-4.5 h-4.5 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
              Continue with GitHub
            </Button>
          </div>

          {/* Divider */}
          <div className="flex items-center my-5" role="separator" aria-label="Or sign up with email">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="px-3 text-[0.6875rem] text-gray-500 font-medium">or</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Full Name */}
            <div>
              <Label htmlFor="fullName" className="text-sm font-medium text-gray-700">
                Full name <span className="text-red-500" aria-hidden="true">*</span>
              </Label>
              <div className="relative mt-1.5">
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Jane Smith"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onBlur={handleNameBlur}
                  autoComplete="name"
                  autoFocus
                  required
                  aria-required="true"
                  aria-invalid={nameError ? 'true' : undefined}
                  aria-describedby={nameError ? 'fullName-error' : undefined}
                  className={nameError ? 'border-red-500 focus-visible:ring-red-500/20' : ''}
                />
                {fullName.length >= 2 && !nameError && (
                  <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-600" aria-hidden="true" />
                )}
              </div>
              {nameError && (
                <p id="fullName-error" className="text-xs text-red-600 mt-1" role="alert">{nameError}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                Email address <span className="text-red-500" aria-hidden="true">*</span>
              </Label>
              <div className="relative mt-1.5">
                <Input
                  id="email"
                  type="email"
                  placeholder="jane@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={handleEmailBlur}
                  autoComplete="email"
                  required
                  aria-required="true"
                  aria-invalid={emailError ? 'true' : undefined}
                  aria-describedby={emailError ? 'email-error' : undefined}
                  className={emailError ? 'border-red-500 focus-visible:ring-red-500/20' : ''}
                />
                {email && validateEmail(email) && !emailError && (
                  <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-600" aria-hidden="true" />
                )}
              </div>
              {emailError && (
                <p id="email-error" className="text-xs text-red-600 mt-1" role="alert">{emailError}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                Password <span className="text-red-500" aria-hidden="true">*</span>
              </Label>
              <div className="mt-1.5">
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  showRequirements={true}
                  onValidityChange={setPasswordValid}
                />
              </div>
            </div>

            {/* Company Name */}
            <div>
              <Label htmlFor="companyName" className="text-sm font-medium text-gray-700">
                Company name <span className="font-normal text-gray-400">(optional)</span>
              </Label>
              <Input
                id="companyName"
                type="text"
                placeholder="Acme Inc."
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                autoComplete="organization"
                className="mt-1.5"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-11 bg-brand-primary hover:bg-brand-primary-hover text-white text-base font-semibold mt-6 active:scale-[0.98] transition-all shadow-md shadow-brand-primary/25"
              disabled={!isFormValid()}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                  Creating account...
                </>
              ) : (
                'Create account'
              )}
            </Button>
          </form>

          {/* Footer Links */}
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-500">
              Already have an account?{' '}
              <Link to="/login" className="text-brand-primary font-medium hover:underline">
                Log in
              </Link>
            </p>
          </div>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-400 leading-relaxed">
              By creating an account, you agree to our{' '}
              <Link to="/service" className="text-gray-500 underline hover:text-gray-700">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/policy" className="text-gray-500 underline hover:text-gray-700">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
