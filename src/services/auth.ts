// JWT Authentication Service for Preto.ai
import type { Profile, Workspace } from '@/types';

export interface User {
  id: string;
  email: string;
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
}
