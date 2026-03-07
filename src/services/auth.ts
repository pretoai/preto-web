// JWT Authentication Service for Preto.ai
import type { Profile, Workspace } from '@/types';
import { http } from '@/lib/http/client';
import { API_CONFIG } from '@/config/api';

export interface User {
  id: string;
  email: string;
  email_verified?: boolean;
  created_at: string;
}

interface AuthResponse {
  user: User;
  profile: Profile;
  workspace: Workspace;
  token: string;
  refreshToken: string;
}

interface Session {
  user: User;
  profile: Profile;
  workspace: Workspace;
  token: string;
  expiresAt: number;
}

// OAuth provider types
export type OAuthProvider = 'google' | 'github';

// Password reset types
interface PasswordResetResponse {
  message: string;
}

interface VerificationResponse {
  message: string;
  verified: boolean;
}

// Mock user database
const MOCK_USERS = [
  {
    email: 'demo@preto.ai',
    password: 'demo123',
    userId: 'user-demo-001',
    workspaceId: 'workspace-demo-001',
    workspaceName: 'Demo Workspace',
  },
  {
    email: 'admin@test.com',
    password: 'admin123',
    userId: 'user-admin-001',
    workspaceId: 'workspace-admin-001',
    workspaceName: 'Test Workspace',
  },
];

// Storage keys
const STORAGE_KEYS = {
  TOKEN: 'preto_auth_token',
  REFRESH_TOKEN: 'preto_refresh_token',
  USER_DATA: 'preto_user_data',
  EXPIRES_AT: 'preto_token_expires_at',
} as const;

// Generate a mock JWT token (in production, this would be a real JWT)
function generateMockToken(userId: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({
    sub: userId,
    iat: Date.now(),
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  }));
  const signature = btoa(`mock-signature-${userId}-${Date.now()}`);
  return `${header}.${payload}.${signature}`;
}

// Generate a mock refresh token
function generateRefreshToken(userId: string): string {
  return btoa(`refresh-${userId}-${Date.now()}-${Math.random()}`);
}

// Create mock user, profile, and workspace data
function createAuthData(mockUser: typeof MOCK_USERS[0]): AuthResponse {
  const user: User = {
    id: mockUser.userId,
    email: mockUser.email,
    created_at: new Date().toISOString(),
  };

  const profile: Profile = {
    id: mockUser.userId,
    email: mockUser.email,
    workspace_id: mockUser.workspaceId,
    role: 'owner',
    created_at: new Date().toISOString(),
  };

  const workspace: Workspace = {
    id: mockUser.workspaceId,
    name: mockUser.workspaceName,
    owner_id: mockUser.userId,
    timezone: 'America/Los_Angeles',
    currency: 'USD',
    weekly_report_enabled: true,
    weekly_report_email: mockUser.email,
    created_at: new Date().toISOString(),
  };

  const token = generateMockToken(mockUser.userId);
  const refreshToken = generateRefreshToken(mockUser.userId);

  return { user, profile, workspace, token, refreshToken };
}

export class AuthService {
  /**
   * Sign in with email and password
   */
  static async signIn(email: string, password: string): Promise<AuthResponse> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Find user in mock database
    const mockUser = MOCK_USERS.find(
      u => u.email === email && u.password === password
    );

    if (!mockUser) {
      throw new Error('Invalid email or password');
    }

    const authData = createAuthData(mockUser);

    // Store in localStorage
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    localStorage.setItem(STORAGE_KEYS.TOKEN, authData.token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, authData.refreshToken);
    localStorage.setItem(STORAGE_KEYS.EXPIRES_AT, expiresAt.toString());
    localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify({
      user: authData.user,
      profile: authData.profile,
      workspace: authData.workspace,
    }));

    return authData;
  }

  /**
   * Sign up with email, password, and company name
   */
  static async signUp(
    email: string,
    password: string,
    companyName?: string
  ): Promise<AuthResponse> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 700));

    // Check if user already exists
    const existingUser = MOCK_USERS.find(u => u.email === email);
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Create new mock user
    const newUserId = `user-${Date.now()}`;
    const newWorkspaceId = `workspace-${Date.now()}`;

    const newMockUser = {
      email,
      password,
      userId: newUserId,
      workspaceId: newWorkspaceId,
      workspaceName: companyName || 'My Workspace',
    };

    // Add to mock database (in-memory, will be lost on page refresh)
    MOCK_USERS.push(newMockUser);

    const authData = createAuthData(newMockUser);

    // Store in localStorage
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    localStorage.setItem(STORAGE_KEYS.TOKEN, authData.token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, authData.refreshToken);
    localStorage.setItem(STORAGE_KEYS.EXPIRES_AT, expiresAt.toString());
    localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify({
      user: authData.user,
      profile: authData.profile,
      workspace: authData.workspace,
    }));

    return authData;
  }

  /**
   * Sign out - clear all session data
   */
  static async signOut(): Promise<void> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 200));

    // Clear all auth data from localStorage
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_DATA);
    localStorage.removeItem(STORAGE_KEYS.EXPIRES_AT);
  }

  /**
   * Get current session from localStorage
   * Returns null if no valid session exists
   */
  static getCurrentSession(): Session | null {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const userDataStr = localStorage.getItem(STORAGE_KEYS.USER_DATA);
    const expiresAtStr = localStorage.getItem(STORAGE_KEYS.EXPIRES_AT);

    if (!token || !userDataStr || !expiresAtStr) {
      return null;
    }

    const expiresAt = parseInt(expiresAtStr, 10);

    // Check if token is expired
    if (Date.now() > expiresAt) {
      // Token expired, clear session
      this.signOut();
      return null;
    }

    try {
      const userData = JSON.parse(userDataStr);
      return {
        user: userData.user,
        profile: userData.profile,
        workspace: userData.workspace,
        token,
        expiresAt,
      };
    } catch (error) {
      console.error('Failed to parse user data:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  static isAuthenticated(): boolean {
    return this.getCurrentSession() !== null;
  }

  /**
   * Get current user
   */
  static getCurrentUser(): User | null {
    const session = this.getCurrentSession();
    return session?.user || null;
  }

  /**
   * Refresh the auth token (mock implementation)
   */
  static async refreshToken(): Promise<string | null> {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    const session = this.getCurrentSession();

    if (!refreshToken || !session) {
      return null;
    }

    // Generate new token
    const newToken = generateMockToken(session.user.id);
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    localStorage.setItem(STORAGE_KEYS.TOKEN, newToken);
    localStorage.setItem(STORAGE_KEYS.EXPIRES_AT, expiresAt.toString());

    return newToken;
  }

  // ============================================================================
  // REAL API METHODS (used when VITE_USE_MOCK_DATA=false)
  // ============================================================================

  /**
   * Sign in with email and password (Real API)
   */
  static async signInAPI(
    email: string,
    password: string,
    rememberMe: boolean = false
  ): Promise<AuthResponse & { redirect?: string }> {
    const response = await http.post<{
      access_token: string;
      refresh_token: string;
      user_id: number;
      email: string;
      name: string;
      workspace_id: number;
      workspace_name: string;
      redirect?: string;
    }>('/auth/login', {
      email,
      password,
      remember_me: rememberMe,
    });

    // Transform backend response to match frontend types
    const user: User = {
      id: response.user_id.toString(),
      email: response.email,
      created_at: new Date().toISOString(),
    };

    const profile: Profile = {
      id: response.user_id.toString(),
      email: response.email,
      workspace_id: response.workspace_id.toString(),
      role: 'owner',
      created_at: new Date().toISOString(),
    };

    const workspace: Workspace = {
      id: response.workspace_id.toString(),
      name: response.workspace_name,
      owner_id: response.user_id.toString(),
      timezone: 'UTC',
      currency: 'USD',
      weekly_report_enabled: false,
      weekly_report_email: response.email,
      created_at: new Date().toISOString(),
    };

    // Calculate token expiry based on remember_me
    const expiresAt = rememberMe
      ? Date.now() + 30 * 24 * 60 * 60 * 1000  // 30 days
      : Date.now() + 24 * 60 * 60 * 1000;      // 24 hours

    // Store tokens and session data
    localStorage.setItem(STORAGE_KEYS.TOKEN, response.access_token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refresh_token);
    localStorage.setItem(STORAGE_KEYS.EXPIRES_AT, expiresAt.toString());
    localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify({
      user,
      profile,
      workspace,
    }));

    return {
      user,
      profile,
      workspace,
      token: response.access_token,
      refreshToken: response.refresh_token,
      redirect: response.redirect,
    };
  }

  /**
   * Sign up with email, password, name, and optional company name (Real API)
   */
  static async signUpAPI(
    email: string,
    password: string,
    name: string,
    companyName?: string,
    inviteToken?: string
  ): Promise<AuthResponse & { redirect?: string }> {
    const response = await http.post<{
      access_token: string;
      refresh_token: string;
      user_id: number;
      email: string;
      name: string;
      workspace_id: number;
      workspace_name: string;
      api_key: string;
      redirect?: string;
    }>('/auth/signup', {
      email,
      password,
      name,
      workspace_name: companyName,
      invite_token: inviteToken,
    });

    // Transform backend response to match frontend types
    const user: User = {
      id: response.user_id.toString(),
      email: response.email,
      created_at: new Date().toISOString(),
    };

    const profile: Profile = {
      id: response.user_id.toString(),
      email: response.email,
      workspace_id: response.workspace_id.toString(),
      role: 'owner',
      created_at: new Date().toISOString(),
    };

    const workspace: Workspace = {
      id: response.workspace_id.toString(),
      name: response.workspace_name,
      owner_id: response.user_id.toString(),
      timezone: 'UTC',
      currency: 'USD',
      weekly_report_enabled: false,
      weekly_report_email: response.email,
      created_at: new Date().toISOString(),
    };

    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    // Store tokens and session data
    localStorage.setItem(STORAGE_KEYS.TOKEN, response.access_token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refresh_token);
    localStorage.setItem(STORAGE_KEYS.EXPIRES_AT, expiresAt.toString());
    localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify({
      user,
      profile,
      workspace,
    }));

    return {
      user,
      profile,
      workspace,
      token: response.access_token,
      refreshToken: response.refresh_token,
      redirect: response.redirect,
    };
  }

  /**
   * Initiate OAuth sign-in flow (Real API)
   */
  static signInWithGoogleAPI(redirectUrl?: string): void {
    const returnUrl = redirectUrl || window.location.origin + '/oauth/callback';
    const authUrl = `${API_CONFIG.baseURL}/auth/oauth/google?redirect=${encodeURIComponent(returnUrl)}`;
    window.location.href = authUrl;
  }

  /**
   * Initiate GitHub OAuth sign-in flow (Real API)
   */
  static signInWithGitHubAPI(redirectUrl?: string): void {
    const returnUrl = redirectUrl || window.location.origin + '/oauth/callback';
    const authUrl = `${API_CONFIG.baseURL}/auth/oauth/github?redirect=${encodeURIComponent(returnUrl)}`;
    window.location.href = authUrl;
  }

  /**
   * Handle OAuth callback (Real API)
   */
  static async handleOAuthCallbackAPI(
    provider: OAuthProvider,
    code: string,
    state?: string,
    error?: string
  ): Promise<AuthResponse & { redirect?: string }> {
    if (error) {
      throw new Error(error);
    }

    const response = await http.post<{
      access_token: string;
      refresh_token: string;
      user_id: number;
      email: string;
      name: string;
      workspace_id: number;
      workspace_name: string;
      redirect?: string;
    }>(`/auth/oauth/${provider}/callback`, {
      code,
      state,
    });

    const user: User = {
      id: response.user_id.toString(),
      email: response.email,
      created_at: new Date().toISOString(),
    };

    const profile: Profile = {
      id: response.user_id.toString(),
      email: response.email,
      workspace_id: response.workspace_id.toString(),
      role: 'owner',
      created_at: new Date().toISOString(),
    };

    const workspace: Workspace = {
      id: response.workspace_id.toString(),
      name: response.workspace_name,
      owner_id: response.user_id.toString(),
      timezone: 'UTC',
      currency: 'USD',
      weekly_report_enabled: false,
      weekly_report_email: response.email,
      created_at: new Date().toISOString(),
    };

    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    localStorage.setItem(STORAGE_KEYS.TOKEN, response.access_token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refresh_token);
    localStorage.setItem(STORAGE_KEYS.EXPIRES_AT, expiresAt.toString());
    localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify({ user, profile, workspace }));

    return {
      user,
      profile,
      workspace,
      token: response.access_token,
      refreshToken: response.refresh_token,
      redirect: response.redirect,
    };
  }

  /**
   * Refresh access token (Real API)
   */
  static async refreshTokenAPI(): Promise<string | null> {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

    if (!refreshToken) {
      return null;
    }

    try {
      const response = await http.post<{
        access_token: string;
        refresh_token: string;
      }>('/auth/refresh', {
        refresh_token: refreshToken,
      });

      // Update stored tokens
      const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
      localStorage.setItem(STORAGE_KEYS.TOKEN, response.access_token);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refresh_token);
      localStorage.setItem(STORAGE_KEYS.EXPIRES_AT, expiresAt.toString());

      return response.access_token;
    } catch (error) {
      // Refresh failed, clear session
      this.signOut();
      return null;
    }
  }

  /**
   * Sign out (Real API)
   */
  static async signOutAPI(allDevices: boolean = false): Promise<void> {
    try {
      await http.post('/auth/logout', {
        all_devices: allDevices,
      });
    } catch (error) {
      // Ignore errors, still clear local session
      console.error('Logout error:', error);
    } finally {
      // Clear all auth data from localStorage
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER_DATA);
      localStorage.removeItem(STORAGE_KEYS.EXPIRES_AT);
    }
  }

  /**
   * Forgot password - request reset email (Real API)
   */
  static async forgotPasswordAPI(email: string): Promise<PasswordResetResponse> {
    const response = await http.post<PasswordResetResponse>('/auth/password-reset', {
      email,
    });

    return response;
  }

  /**
   * Reset password with token (Real API)
   */
  static async resetPasswordAPI(
    token: string,
    newPassword: string
  ): Promise<PasswordResetResponse> {
    const response = await http.post<PasswordResetResponse>('/auth/password-reset-confirm', {
      token,
      new_password: newPassword,
    });

    // Clear all sessions after password reset
    this.signOut();

    return response;
  }

  /**
   * Resend email verification (Real API)
   */
  static async resendVerificationAPI(): Promise<VerificationResponse> {
    const response = await http.post<VerificationResponse>('/auth/resend-verification');
    return response;
  }

  /**
   * Verify email with token (Real API)
   */
  static async verifyEmailAPI(token: string): Promise<VerificationResponse> {
    const response = await http.post<VerificationResponse>('/auth/verify-email', {
      token,
    });

    // Update user data to mark email as verified
    const userDataStr = localStorage.getItem(STORAGE_KEYS.USER_DATA);
    if (userDataStr) {
      try {
        const userData = JSON.parse(userDataStr);
        userData.user.email_verified = true;
        localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(userData));
      } catch (error) {
        console.error('Failed to update user data:', error);
      }
    }

    return response;
  }
}
