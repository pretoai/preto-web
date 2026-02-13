import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AuthService } from '@/services/auth';
import type { User, Profile, Workspace } from '@/types';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  workspace: Workspace | null;
  loading: boolean;
  onboardingComplete: boolean;
  signInWithUsername: (username: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithUsername: (username: string, password: string, companyName?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  completeOnboarding: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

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

  const signInWithUsername = async (username: string, password: string) => {
    try {
      // If username contains @, use it as email directly, otherwise append @miaoda.com
      const email = username.includes('@') ? username : `${username}@miaoda.com`;

      const authData = await AuthService.signIn(email, password);

      // Update state
      setUser(authData.user);
      setProfile(authData.profile);
      setWorkspace(authData.workspace);

      // Check onboarding status after login
      const onboardingStatus = localStorage.getItem('onboarding_complete');
      setOnboardingComplete(onboardingStatus === 'true');

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUpWithUsername = async (username: string, password: string, companyName?: string) => {
    try {
      // If username contains @, use it as email directly, otherwise append @miaoda.com
      const email = username.includes('@') ? username : `${username}@miaoda.com`;

      const authData = await AuthService.signUp(email, password, companyName);

      // Update state
      setUser(authData.user);
      setProfile(authData.profile);
      setWorkspace(authData.workspace);

      // New users haven't completed onboarding
      localStorage.setItem('onboarding_complete', 'false');
      setOnboardingComplete(false);

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await AuthService.signOut();
    setUser(null);
    setProfile(null);
    setWorkspace(null);
    setOnboardingComplete(false);
    localStorage.removeItem('onboarding_complete');
  };

  const completeOnboarding = () => {
    localStorage.setItem('onboarding_complete', 'true');
    setOnboardingComplete(true);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      workspace, 
      loading, 
      onboardingComplete,
      signInWithUsername, 
      signUpWithUsername, 
      signOut, 
      refreshProfile,
      completeOnboarding 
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
