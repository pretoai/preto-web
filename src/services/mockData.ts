// Centralized Mock Data Service for Preto.ai
import type {
  Profile,
  Workspace,
  ApiKey,
  Request,
  Recommendation,
  Alert,
  AlertHistory,
  TeamInvitation,
  UsageBreakdown,
  DailySpend,
  KPIData,
  RequestFilters,
  UserRole,
  AgentRunSummary,
  AgentRunStatsResponse,
  AgentRunListResponse,
} from '@/types';

// Helper to simulate network delay
const simulateDelay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

// Mock data storage
const MOCK_DATA = {
  profiles: [
    {
      id: 'user-demo-001',
      email: 'demo@preto.ai',
      workspace_id: 'workspace-demo-001',
      role: 'owner' as UserRole,
      created_at: '2026-01-15T10:00:00Z',
    },
    {
      id: 'user-admin-001',
      email: 'admin@test.com',
      workspace_id: 'workspace-admin-001',
      role: 'owner' as UserRole,
      created_at: '2026-01-10T08:00:00Z',
    },
  ],

  workspaces: [
    {
      id: 'workspace-demo-001',
      name: 'Demo Workspace',
      owner_id: 'user-demo-001',
      timezone: 'America/Los_Angeles',
      currency: 'USD',
      weekly_report_enabled: true,
      weekly_report_email: 'demo@preto.ai',
      created_at: '2026-01-15T10:00:00Z',
    },
    {
      id: 'workspace-admin-001',
      name: 'Test Workspace',
      owner_id: 'user-admin-001',
      timezone: 'America/New_York',
      currency: 'USD',
      weekly_report_enabled: false,
      weekly_report_email: null,
      created_at: '2026-01-10T08:00:00Z',
    },
  ],

  apiKeys: [
    {
      id: 'key-001',
      workspace_id: 'workspace-demo-001',
      name: 'Production API Key',
      key_preview: 'preto_sk_...abc123',
      key_hash: 'mock-hash-001',
      status: 'active',
      created_at: '2026-01-20T12:00:00Z',
    },
    {
      id: 'key-002',
      workspace_id: 'workspace-demo-001',
      name: 'Development API Key',
      key_preview: 'preto_sk_...def456',
      key_hash: 'mock-hash-002',
      status: 'active',
      created_at: '2026-01-18T09:30:00Z',
    },
    {
      id: 'key-003',
      workspace_id: 'workspace-demo-001',
      name: 'Old API Key',
      key_preview: 'preto_sk_...xyz789',
      key_hash: 'mock-hash-003',
      status: 'revoked',
      created_at: '2026-01-05T15:20:00Z',
    },
  ],

  requests: [
    { id: 'req-1', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T14:32:15Z', model: 'gpt-4', input_tokens: 450, output_tokens: 320, cost: 0.0385, feature: 'chat-completion', status: 200, latency: 1250, environment: 'production' },
    { id: 'req-2', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T14:31:42Z', model: 'gpt-3.5-turbo', input_tokens: 280, output_tokens: 150, cost: 0.0086, feature: 'summarization', status: 200, latency: 850, environment: 'production' },
    { id: 'req-3', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T14:30:18Z', model: 'gpt-4-turbo', input_tokens: 620, output_tokens: 480, cost: 0.0550, feature: 'code-generation', status: 200, latency: 1580, environment: 'staging' },
    { id: 'req-4', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T14:29:05Z', model: 'gpt-4', input_tokens: 380, output_tokens: 290, cost: 0.0335, feature: 'translation', status: 200, latency: 1120, environment: 'production' },
    { id: 'req-5', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T14:27:33Z', model: 'gpt-3.5-turbo', input_tokens: 195, output_tokens: 120, cost: 0.0063, feature: 'chat-completion', status: 200, latency: 720, environment: 'production' },
    { id: 'req-6', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T13:45:22Z', model: 'gpt-4', input_tokens: 520, output_tokens: 410, cost: 0.0465, feature: 'chat-completion', status: 200, latency: 1340, environment: 'production' },
    { id: 'req-7', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T13:22:11Z', model: 'gpt-4-turbo', input_tokens: 710, output_tokens: 550, cost: 0.0630, feature: 'code-generation', status: 500, latency: 890, environment: 'production' },
    { id: 'req-8', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T12:58:45Z', model: 'gpt-3.5-turbo', input_tokens: 340, output_tokens: 180, cost: 0.0104, feature: 'summarization', status: 200, latency: 680, environment: 'staging' },
    // TTS requests with character-based billing
    { id: 'req-9', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T12:45:00Z', model: 'tts-1', input_tokens: 0, output_tokens: 0, cost: 0.0150, feature: 'voice-synthesis', status: 200, latency: 2100, environment: 'production', input_characters: 1000 },
    { id: 'req-10', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T12:40:00Z', model: 'eleven_multilingual_v2', input_tokens: 0, output_tokens: 0, cost: 0.0300, feature: 'voice-synthesis', status: 200, latency: 3200, environment: 'production', input_characters: 2500 },
    // Agent run requests with context utilization
    { id: 'req-11', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T12:30:00Z', model: 'gpt-4', input_tokens: 12000, output_tokens: 850, cost: 0.6400, feature: 'research-agent', status: 200, latency: 4500, environment: 'production', agent_run_id: 'run-abc-123', context_utilization_pct: 78.5 },
    { id: 'req-12', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T12:30:15Z', model: 'gpt-4', input_tokens: 15000, output_tokens: 420, cost: 0.7700, feature: 'research-agent', status: 200, latency: 3800, environment: 'production', agent_run_id: 'run-abc-123', context_utilization_pct: 94.2 },
    { id: 'req-13', workspace_id: 'workspace-demo-001', timestamp: '2026-02-13T11:00:00Z', model: 'gpt-3.5-turbo', input_tokens: 800, output_tokens: 200, cost: 0.0020, feature: 'chat-completion', status: 200, latency: 450, environment: 'production', context_utilization_pct: 12.5 },
  ],

  agentRuns: [
    {
      agent_run_id: 'run-abc-123',
      workspace_id: 1,
      started_at: '2026-02-13T12:30:00Z',
      ended_at: '2026-02-13T12:31:30Z',
      request_count: 5,
      total_cost_cents: 245,
      total_prompt_tokens: 45000,
      total_completion_tokens: 3200,
      models_used: ['gpt-4', 'gpt-3.5-turbo'],
      providers_used: ['openai'],
      feature_tag: 'research-agent',
      duration_ms: 90000,
    },
    {
      agent_run_id: 'run-def-456',
      workspace_id: 1,
      started_at: '2026-02-13T11:00:00Z',
      ended_at: '2026-02-13T11:02:15Z',
      request_count: 8,
      total_cost_cents: 420,
      total_prompt_tokens: 68000,
      total_completion_tokens: 5100,
      models_used: ['gpt-4', 'gpt-4-turbo'],
      providers_used: ['openai'],
      feature_tag: 'code-review-agent',
      duration_ms: 135000,
    },
    {
      agent_run_id: 'run-ghi-789',
      workspace_id: 1,
      started_at: '2026-02-12T16:00:00Z',
      ended_at: '2026-02-12T16:00:45Z',
      request_count: 3,
      total_cost_cents: 85,
      total_prompt_tokens: 12000,
      total_completion_tokens: 1800,
      models_used: ['gpt-3.5-turbo'],
      providers_used: ['openai'],
      feature_tag: 'summarization-agent',
      duration_ms: 45000,
    },
  ],

  recommendations: [
    {
      id: 'rec-001',
      workspace_id: 'workspace-demo-001',
      type: 'model_downgrade' as const,
      severity: 'high' as const,
      title: 'Switch simple tasks to GPT-3.5 Turbo',
      description: '8,234 requests with <500 tokens could use a cheaper model',
      monthly_savings: 156.80,
      affected_requests: 8234,
      risk_level: 'low',
      effort: 'easy',
      status: 'active' as const,
      created_at: '2026-02-10T08:00:00Z',
    },
    {
      id: 'rec-002',
      workspace_id: 'workspace-demo-001',
      type: 'duplicate_caching' as const,
      severity: 'medium' as const,
      title: 'Cache duplicate prompts',
      description: '2,145 identical prompts detected in the last 7 days',
      monthly_savings: 89.40,
      affected_requests: 2145,
      risk_level: 'low',
      effort: 'medium',
      status: 'active' as const,
      created_at: '2026-02-09T10:30:00Z',
    },
    {
      id: 'rec-003',
      workspace_id: 'workspace-demo-001',
      type: 'prompt_optimization' as const,
      severity: 'medium' as const,
      title: 'Optimize bloated prompts',
      description: '1,523 prompts exceed 2000 tokens with repetitive content',
      monthly_savings: 66.30,
      affected_requests: 1523,
      risk_level: 'medium',
      effort: 'hard',
      status: 'active' as const,
      created_at: '2026-02-08T14:15:00Z',
    },
  ],

  alerts: [
    {
      id: 'alert-001',
      workspace_id: 'workspace-demo-001',
      name: 'Daily Spend Limit',
      type: 'daily_limit' as const,
      threshold: 100,
      severity: 'warning' as const,
      status: 'active',
      notification_channels: [
        { type: 'email' as const, value: 'demo@preto.ai' },
      ],
      created_at: '2026-02-01T09:00:00Z',
    },
    {
      id: 'alert-002',
      workspace_id: 'workspace-demo-001',
      name: 'Error Rate Monitor',
      type: 'error_rate' as const,
      threshold: 5,
      severity: 'critical' as const,
      status: 'active',
      notification_channels: [
        { type: 'email' as const, value: 'demo@preto.ai' },
        { type: 'slack' as const, value: '#alerts' },
      ],
      created_at: '2026-02-01T09:00:00Z',
    },
  ],

  teamInvitations: [
    {
      id: 'inv-001',
      workspace_id: 'workspace-demo-001',
      email: 'teammate@example.com',
      role: 'admin' as UserRole,
      status: 'pending',
      invited_by: 'user-demo-001',
      created_at: '2026-02-12T10:00:00Z',
    },
  ],
};

export class MockDataService {
  // Profile operations
  static async getProfile(userId: string): Promise<Profile | null> {
    await simulateDelay(200);
    return MOCK_DATA.profiles.find(p => p.id === userId) || null;
  }

  static async getWorkspaceProfiles(workspaceId: string): Promise<Profile[]> {
    await simulateDelay(250);
    return MOCK_DATA.profiles.filter(p => p.workspace_id === workspaceId);
  }

  static async updateProfileRole(profileId: string, role: UserRole): Promise<void> {
    await simulateDelay(300);
    const profile = MOCK_DATA.profiles.find(p => p.id === profileId);
    if (profile) {
      profile.role = role;
    }
  }

  // Workspace operations
  static async getWorkspace(workspaceId: string): Promise<Workspace | null> {
    await simulateDelay(200);
    return MOCK_DATA.workspaces.find(w => w.id === workspaceId) || null;
  }

  static async updateWorkspace(
    workspaceId: string,
    updates: Partial<Workspace>
  ): Promise<void> {
    await simulateDelay(300);
    const workspace = MOCK_DATA.workspaces.find(w => w.id === workspaceId);
    if (workspace) {
      Object.assign(workspace, updates);
    }
  }

  // API Keys operations
  static async getApiKeys(workspaceId: string): Promise<ApiKey[]> {
    await simulateDelay(250);
    return MOCK_DATA.apiKeys.filter(k => k.workspace_id === workspaceId);
  }

  static async createApiKey(
    workspaceId: string,
    name: string,
    keyPreview: string,
    keyHash: string
  ): Promise<ApiKey> {
    await simulateDelay(400);
    const newKey: ApiKey = {
      id: `key-${Date.now()}`,
      workspace_id: workspaceId,
      name,
      key_preview: keyPreview,
      key_hash: keyHash,
      status: 'active',
      created_at: new Date().toISOString(),
    };
    MOCK_DATA.apiKeys.push(newKey);
    return newKey;
  }

  static async revokeApiKey(keyId: string): Promise<void> {
    await simulateDelay(300);
    const key = MOCK_DATA.apiKeys.find(k => k.id === keyId);
    if (key) {
      key.status = 'revoked';
    }
  }

  // Request operations
  static async getRequests(
    workspaceId: string,
    filters?: RequestFilters,
    limit = 50,
    offset = 0
  ): Promise<Request[]> {
    await simulateDelay(350);

    let filtered = MOCK_DATA.requests.filter(r => r.workspace_id === workspaceId);

    // Apply filters
    if (filters?.model?.length) {
      filtered = filtered.filter(r => filters.model!.includes(r.model));
    }
    if (filters?.feature?.length) {
      filtered = filtered.filter(r => r.feature && filters.feature!.includes(r.feature));
    }
    if (filters?.environment?.length) {
      filtered = filtered.filter(r => r.environment && filters.environment!.includes(r.environment));
    }
    if (filters?.status?.length) {
      filtered = filtered.filter(r => filters.status!.includes(r.status));
    }
    if (filters?.cost_min !== undefined) {
      filtered = filtered.filter(r => r.cost >= filters.cost_min!);
    }
    if (filters?.cost_max !== undefined) {
      filtered = filtered.filter(r => r.cost <= filters.cost_max!);
    }
    if (filters?.date_from) {
      filtered = filtered.filter(r => r.timestamp >= filters.date_from!);
    }
    if (filters?.date_to) {
      filtered = filtered.filter(r => r.timestamp <= filters.date_to!);
    }

    // Sort by timestamp descending
    filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Apply pagination
    return filtered.slice(offset, offset + limit);
  }

  static async getRequest(requestId: string): Promise<Request | null> {
    await simulateDelay(200);
    return MOCK_DATA.requests.find(r => r.id === requestId) || null;
  }

  static async getRequestCount(
    workspaceId: string,
    filters?: RequestFilters
  ): Promise<number> {
    await simulateDelay(150);

    let filtered = MOCK_DATA.requests.filter(r => r.workspace_id === workspaceId);

    if (filters?.date_from) {
      filtered = filtered.filter(r => r.timestamp >= filters.date_from!);
    }
    if (filters?.date_to) {
      filtered = filtered.filter(r => r.timestamp <= filters.date_to!);
    }

    return filtered.length;
  }

  // KPI operations
  static async getKPIData(
    workspaceId: string,
    dateFrom: string,
    dateTo: string
  ): Promise<KPIData> {
    await simulateDelay(300);

    // For demo purposes, return hardcoded KPI data
    return {
      total_spend: 1247.83,
      total_requests: 45678,
      avg_cost_per_request: 0.0273,
      available_savings: 312.50,
      spend_change: 12.5,
      requests_change: 8.3,
      avg_cost_change: -3.2,
    };
  }

  // Usage breakdown operations
  static async getUsageByModel(
    workspaceId: string,
    dateFrom: string,
    dateTo: string
  ): Promise<UsageBreakdown[]> {
    await simulateDelay(300);

    // For demo purposes, return hardcoded model breakdown
    return [
      { name: 'gpt-4', requests: 12500, tokens: 2500000, cost: 625.00, percentage: 50.1 },
      { name: 'gpt-4-turbo', requests: 8200, tokens: 1640000, cost: 328.00, percentage: 26.3 },
      { name: 'gpt-3.5-turbo', requests: 24978, tokens: 1498680, cost: 294.83, percentage: 23.6 },
    ];
  }

  static async getUsageByFeature(
    workspaceId: string,
    dateFrom: string,
    dateTo: string
  ): Promise<UsageBreakdown[]> {
    await simulateDelay(300);

    // For demo purposes, return hardcoded feature breakdown
    return [
      { name: 'chat-completion', requests: 18500, tokens: 3700000, cost: 555.00, percentage: 44.5 },
      { name: 'code-generation', requests: 12300, tokens: 2460000, cost: 369.00, percentage: 29.6 },
      { name: 'summarization', requests: 8900, tokens: 1780000, cost: 213.60, percentage: 17.1 },
      { name: 'translation', requests: 5978, tokens: 898680, cost: 110.23, percentage: 8.8 },
    ];
  }

  static async getDailySpend(
    workspaceId: string,
    dateFrom: string,
    dateTo: string
  ): Promise<DailySpend[]> {
    await simulateDelay(300);

    // For demo purposes, return hardcoded daily spend data
    return [
      { date: '2026-02-09', 'gpt-4': 45.20, 'gpt-3.5-turbo': 12.30, 'gpt-4-turbo': 28.50 },
      { date: '2026-02-10', 'gpt-4': 52.10, 'gpt-3.5-turbo': 15.20, 'gpt-4-turbo': 31.20 },
      { date: '2026-02-11', 'gpt-4': 48.30, 'gpt-3.5-turbo': 13.80, 'gpt-4-turbo': 29.10 },
      { date: '2026-02-12', 'gpt-4': 55.40, 'gpt-3.5-turbo': 16.50, 'gpt-4-turbo': 33.80 },
      { date: '2026-02-13', 'gpt-4': 51.20, 'gpt-3.5-turbo': 14.90, 'gpt-4-turbo': 30.50 },
    ];
  }

  // Recommendation operations
  static async getRecommendations(
    workspaceId: string,
    status?: string
  ): Promise<Recommendation[]> {
    await simulateDelay(250);

    let filtered = MOCK_DATA.recommendations.filter(r => r.workspace_id === workspaceId);

    if (status) {
      filtered = filtered.filter(r => r.status === status);
    }

    return filtered.sort((a, b) => b.monthly_savings - a.monthly_savings);
  }

  static async getRecommendation(id: string): Promise<Recommendation | null> {
    await simulateDelay(200);
    return MOCK_DATA.recommendations.find(r => r.id === id) || null;
  }

  static async updateRecommendationStatus(
    id: string,
    status: string,
    dismissedReason?: string,
    remindAt?: string
  ): Promise<void> {
    await simulateDelay(300);
    const rec = MOCK_DATA.recommendations.find(r => r.id === id);
    if (rec) {
      rec.status = status as any;
      if (dismissedReason) rec.dismissed_reason = dismissedReason;
      if (remindAt) rec.remind_at = remindAt;
    }
  }

  // Alert operations
  static async getAlerts(workspaceId: string): Promise<Alert[]> {
    await simulateDelay(250);
    return MOCK_DATA.alerts.filter(a => a.workspace_id === workspaceId);
  }

  static async getAlert(id: string): Promise<Alert | null> {
    await simulateDelay(200);
    return MOCK_DATA.alerts.find(a => a.id === id) || null;
  }

  static async createAlert(alert: Omit<Alert, 'id' | 'created_at'>): Promise<Alert> {
    await simulateDelay(400);
    const newAlert: Alert = {
      ...alert,
      id: `alert-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    MOCK_DATA.alerts.push(newAlert);
    return newAlert;
  }

  static async updateAlert(id: string, updates: Partial<Alert>): Promise<void> {
    await simulateDelay(300);
    const alert = MOCK_DATA.alerts.find(a => a.id === id);
    if (alert) {
      Object.assign(alert, updates);
    }
  }

  static async deleteAlert(id: string): Promise<void> {
    await simulateDelay(300);
    const index = MOCK_DATA.alerts.findIndex(a => a.id === id);
    if (index !== -1) {
      MOCK_DATA.alerts.splice(index, 1);
    }
  }

  static async getAlertHistory(workspaceId: string): Promise<AlertHistory[]> {
    await simulateDelay(250);
    // For demo purposes, return empty array
    return [];
  }

  // Team invitation operations
  static async getTeamInvitations(workspaceId: string): Promise<TeamInvitation[]> {
    await simulateDelay(250);
    return MOCK_DATA.teamInvitations.filter(i => i.workspace_id === workspaceId);
  }

  static async createTeamInvitation(
    workspaceId: string,
    email: string,
    role: UserRole,
    invitedBy: string
  ): Promise<TeamInvitation> {
    await simulateDelay(400);
    const newInvitation: TeamInvitation = {
      id: `inv-${Date.now()}`,
      workspace_id: workspaceId,
      email,
      role,
      status: 'pending',
      invited_by: invitedBy,
      created_at: new Date().toISOString(),
    };
    MOCK_DATA.teamInvitations.push(newInvitation);
    return newInvitation;
  }

  static async deleteTeamInvitation(id: string): Promise<void> {
    await simulateDelay(300);
    const index = MOCK_DATA.teamInvitations.findIndex(i => i.id === id);
    if (index !== -1) {
      MOCK_DATA.teamInvitations.splice(index, 1);
    }
  }

  static async getAgentRuns(_params?: any): Promise<AgentRunListResponse> {
    await simulateDelay(400);
    return {
      runs: MOCK_DATA.agentRuns as AgentRunSummary[],
      total: MOCK_DATA.agentRuns.length,
      page: 1,
      page_size: 50,
    };
  }

  static async getAgentRunDetail(runId: string): Promise<any> {
    await simulateDelay(300);
    const run = MOCK_DATA.agentRuns.find(r => r.agent_run_id === runId);
    const requests = MOCK_DATA.requests.filter(
      (r: any) => r.agent_run_id === runId
    );
    return { summary: run, requests };
  }

  static async getAgentRunStats(_params?: any): Promise<AgentRunStatsResponse> {
    await simulateDelay(300);
    return {
      total_runs: MOCK_DATA.agentRuns.length,
      avg_cost_cents: 250,
      median_cost_cents: 245,
      p95_cost_cents: 420,
      avg_requests_per_run: 5.3,
      total_cost_cents: 750,
    };
  }
}
