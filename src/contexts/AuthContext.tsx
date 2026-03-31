import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AuthService, type OAuthProvider } from '@/services/auth';
import { API_CONFIG } from '@/config/api';
import type { User, Profile, Workspace } from '@/types';
import { posthog } from '@/lib/analytics/posthog';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  workspace: Workspace | null;
  loading: boolean;
  onboardingComplete: boolean;
  redirectUrl: string | null;
  signInWithUsername: (username: string, password: string, rememberMe?: boolean) => Promise<{ error: Error | null }>;
  signUpWithUsername: (username: string, password: string, name: string, companyName?: string, inviteToken?: string) => Promise<{ error: Error | null }>;
  signInWithOAuth: (provider: OAuthProvider, redirectUrl?: string) => void;
  handleOAuthCallback: (provider: OAuthProvider, code: string, state?: string, error?: string) => Promise<{ error: Error | null }>;
  signOut: (allDevices?: boolean) => Promise<void>;
  refreshProfile: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resendVerificationEmail: () => Promise<{ error: Error | null }>;
  verifyEmail: (token: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);

  const refreshProfile = async () => {
    const session = AuthService.getCurrentSession();

    if (!session) {
      setUser(null);
      setProfile(null);
      setWorkspace(null);
      setOnboardingComplete(false);
      return;
    }

    setUser(session.user);
    setProfile(session.profile);
    setWorkspace(session.workspace);

    // Check onboarding status from localStorage
    const onboardingStatus = localStorage.getItem('onboarding_complete');
    setOnboardingComplete(onboardingStatus === 'true');
  };

  useEffect(() => {
    // Initialize session from localStorage
    const session = AuthService.getCurrentSession();

    if (session) {
      setUser(session.user);
      setProfile(session.profile);
      setWorkspace(session.workspace);

      // Check onboarding status
      const onboardingStatus = localStorage.getItem('onboarding_complete');
      setOnboardingComplete(onboardingStatus === 'true');
    }

    setLoading(false);
  }, []);

  const signInWithUsername = async (username: string, password: string, rememberMe: boolean = false) => {
    try {
      // If username contains @, use it as email directly, otherwise append @miaoda.com
      const email = username.includes('@') ? username : `${username}@miaoda.com`;

      // Use real API if not in mock mode
      const authData = API_CONFIG.useMockData
        ? await AuthService.signIn(email, password)
        : await AuthService.signInAPI(email, password, rememberMe);

      // Update state
      setUser(authData.user);
      setProfile(authData.profile);
      setWorkspace(authData.workspace);

      // Store redirect URL from backend
      const redirect = (authData as any).redirect as string | undefined;
      if (redirect) {
        setRedirectUrl(redirect);
      }

      // Store current workspace ID for header injection
      if (authData.workspace?.id) {
        localStorage.setItem('preto_current_workspace_id', authData.workspace.id);
      }

      // For backward compatibility with localStorage-based logic
      const isOnboardingComplete = redirect === '/dashboard';
      localStorage.setItem('onboarding_complete', isOnboardingComplete ? 'true' : 'false');
      setOnboardingComplete(isOnboardingComplete);

      // Identify user in PostHog
      posthog.identify(authData.user.id, { email: authData.user.email });
      if (authData.workspace?.id) {
        posthog.group('workspace', authData.workspace.id, { name: authData.workspace.name });
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUpWithUsername = async (
    username: string,
    password: string,
    name: string,
    companyName?: string,
    inviteToken?: string
  ) => {
    try {
      // If username contains @, use it as email directly, otherwise append @miaoda.com
      const email = username.includes('@') ? username : `${username}@miaoda.com`;

      // Use real API if not in mock mode
      const authData = API_CONFIG.useMockData
        ? await AuthService.signUp(email, password, companyName)
        : await AuthService.signUpAPI(email, password, name, companyName, inviteToken);

      // Update state
      setUser(authData.user);
      setProfile(authData.profile);
      setWorkspace(authData.workspace);

      // Store redirect URL from backend
      const redirect = (authData as any).redirect as string | undefined;
      if (redirect) {
        setRedirectUrl(redirect);
      }

      // Store current workspace ID for header injection
      if (authData.workspace?.id) {
        localStorage.setItem('preto_current_workspace_id', authData.workspace.id);
      }

      // For backward compatibility with localStorage-based logic
      const isOnboardingComplete = redirect === '/dashboard';
      localStorage.setItem('onboarding_complete', isOnboardingComplete ? 'true' : 'false');
      setOnboardingComplete(isOnboardingComplete);

      // Identify user in PostHog
      posthog.identify(authData.user.id, { email: authData.user.email });
      if (authData.workspace?.id) {
        posthog.group('workspace', authData.workspace.id, { name: authData.workspace.name });
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async (allDevices: boolean = false) => {
    // Use real API if not in mock mode
    if (API_CONFIG.useMockData) {
      await AuthService.signOut();
    } else {
      await AuthService.signOutAPI(allDevices);
    }

    setUser(null);
    setProfile(null);
    setWorkspace(null);
    setOnboardingComplete(false);
    localStorage.removeItem('onboarding_complete');
    localStorage.removeItem('preto_current_workspace_id');
    posthog.reset();
  };

  const signInWithOAuth = (provider: OAuthProvider, redirectUrl?: string) => {
    // OAuth sign-in redirects to provider, always uses real API
    if (provider === 'google') {
      AuthService.signInWithGoogleAPI(redirectUrl);
    } else if (provider === 'github') {
      AuthService.signInWithGitHubAPI(redirectUrl);
    }
  };

  const handleOAuthCallback = async (
    provider: OAuthProvider,
    code: string,
    state?: string,
    error?: string
  ) => {
    try {
      if (error) {
        throw new Error(error);
      }

      const authData = await AuthService.handleOAuthCallbackAPI(provider, code, state, error);

      // Update state
      setUser(authData.user);
      setProfile(authData.profile);
      setWorkspace(authData.workspace);

      // Store current workspace ID
      if (authData.workspace?.id) {
        localStorage.setItem('preto_current_workspace_id', authData.workspace.id);
      }

      // OAuth accounts are auto-verified, check onboarding status
      const onboardingStatus = localStorage.getItem('onboarding_complete');
      setOnboardingComplete(onboardingStatus === 'true');

      // Identify user in PostHog
      posthog.identify(authData.user.id, { email: authData.user.email });
      if (authData.workspace?.id) {
        posthog.group('workspace', authData.workspace.id, { name: authData.workspace.name });
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const resendVerificationEmail = async () => {
    try {
      await AuthService.resendVerificationAPI();
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const verifyEmail = async (token: string) => {
    try {
      await AuthService.verifyEmailAPI(token);

      // Update user state to mark email as verified
      if (user) {
        setUser({ ...user, email_verified: true });
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const completeOnboarding = async () => {
    try {
      // Call backend API if not in mock mode
      if (!API_CONFIG.useMockData) {
        const { completeOnboarding: completeOnboardingAPI } = await import('@/services/api');
        await completeOnboardingAPI();
      }

      // Update local state
      localStorage.setItem('onboarding_complete', 'true');
      setOnboardingComplete(true);
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      // Still update local state even if API call fails
      localStorage.setItem('onboarding_complete', 'true');
      setOnboardingComplete(true);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      workspace,
      loading,
      onboardingComplete,
      redirectUrl,
      signInWithUsername,
      signUpWithUsername,
      signInWithOAuth,
      handleOAuthCallback,
      signOut,
      refreshProfile,
      completeOnboarding,
      resendVerificationEmail,
      verifyEmail,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
