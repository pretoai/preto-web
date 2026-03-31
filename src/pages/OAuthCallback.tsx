import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import { useAuth } from '@/contexts/AuthContext';
import type { OAuthProvider } from '@/services/auth';
import { Events } from '@/lib/analytics/events';

export default function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { handleOAuthCallback } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const processed = useRef(false);
  const ph = usePostHog();

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const processCallback = async () => {
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const errorParam = searchParams.get('error');
      const provider = (searchParams.get('provider') || 'google') as OAuthProvider;

      if (errorParam) {
        if (errorParam === 'access_denied') {
          setError('Sign in was cancelled');
        } else if (errorParam === 'account_exists') {
          setError('An account already exists with this email. Please sign in instead.');
        } else {
          setError('OAuth authentication failed');
        }
        ph?.capture(Events.OAUTH_FAILED, { provider, error_message: errorParam });
        setTimeout(() => navigate('/login'), 3000);
        return;
      }

      if (!code) {
        setError('Missing authorization code');
        setTimeout(() => navigate('/login'), 3000);
        return;
      }

      const result = await handleOAuthCallback(provider, code, state ?? undefined, errorParam ?? undefined);

      if (result.error) {
        ph?.capture(Events.OAUTH_FAILED, { provider, error_message: result.error.message });
        setError(result.error.message);
        setTimeout(() => navigate('/login'), 3000);
      } else {
        ph?.capture(Events.OAUTH_COMPLETED, { provider });
        // Success - check onboarding status
        const onboardingStatus = localStorage.getItem('onboarding_complete');
        const isOnboardingComplete = onboardingStatus === 'true';

        // Redirect to stored location or default based on onboarding status
        const storedRedirect = localStorage.getItem('preto_login_redirect');
        localStorage.removeItem('preto_login_redirect');

        const defaultRedirect = isOnboardingComplete ? '/dashboard' : '/onboarding/connect';
        navigate(storedRedirect || defaultRedirect, { replace: true });
      }
    };

    processCallback();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        {error ? (
          <>
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">{error}</h2>
            <p className="text-gray-600">Redirecting to login...</p>
          </>
        ) : (
          <>
            <div className="inline-flex items-center justify-center w-16 h-16 mb-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Completing sign in...</h2>
            <p className="text-gray-600">Please wait a moment</p>
          </>
        )}
      </div>
    </div>
  );
}
