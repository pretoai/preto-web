// Real API Service Layer for Preto.ai
// All methods call actual backend endpoints

import { http } from '@/lib/http/client';
import type { PaginatedResponse } from '@/lib/http/types';
import type {
  Profile,
  Workspace,
  ApiKey,
  ProviderKey,
  Request,
  KPIData,
  UsageBreakdown,
  DailySpend,
  Recommendation,
  Alert,
  AlertHistory,
  TeamInvitation,
  UserRole,
} from '@/types';

// ============================================================================
// PROFILE OPERATIONS
// ============================================================================

export async function getProfile(userId: string): Promise<Profile> {
  return http.get<Profile>(`/profiles/${userId}`);
}

export async function getWorkspaceProfiles(workspaceId: string): Promise<Profile[]> {
  return http.get<Profile[]>(`/workspaces/${workspaceId}/profiles`);
}

export async function updateProfileRole(
  profileId: string,
  role: UserRole
): Promise<Profile> {
  return http.patch<Profile>(`/profiles/${profileId}`, { role });
}

// ============================================================================
// WORKSPACE OPERATIONS
// ============================================================================

export async function getWorkspace(workspaceId: string): Promise<Workspace> {
  return http.get<Workspace>(`/workspaces/${workspaceId}`);
}

export async function updateWorkspace(
  workspaceId: string,
  data: Partial<Workspace>
): Promise<Workspace> {
  return http.patch<Workspace>(`/workspaces/${workspaceId}`, data);
}

export async function getWorkspaces(): Promise<Workspace[]> {
  return http.get<Workspace[]>('/workspaces');
}

export async function createWorkspace(name: string): Promise<Workspace> {
  return http.post<Workspace>('/workspaces', { name });
}

export async function deleteWorkspace(workspaceId: string): Promise<void> {
  return http.delete<void>(`/workspaces/${workspaceId}`);
}

export async function cancelWorkspaceDeletion(workspaceId: string): Promise<void> {
  return http.post<void>(`/workspaces/${workspaceId}/cancel-deletion`);
}

// ============================================================================
// API KEYS OPERATIONS
// ============================================================================

function mapPretoKey(r: any): ApiKey {
  return {
    id: String(r.id),
    name: r.name,
    description: r.description,
    key_prefix: r.key_prefix || '',
    hint: r.hint || '',
    is_active: r.is_active,
    created_at: r.created_at,
    last_used_at: r.last_used_at,
    monthly_budget_usd: r.monthly_budget_usd ?? null,
    tpm_limit: r.tpm_limit ?? null,
    rpm_limit: r.rpm_limit ?? null,
    allowed_models: r.allowed_models ?? null,
  };
}

export async function getApiKeys(): Promise<ApiKey[]> {
  const keys = await http.get<any[]>('/keys/preto');
  return keys.map(mapPretoKey);
}

export async function createApiKey(
  name: string,
  options?: {
    monthly_budget_usd?: number;
    tpm_limit?: number;
    rpm_limit?: number;
    allowed_models?: string[];
  }
): Promise<ApiKey & { api_key: string }> {
  const r = await http.post<any>('/keys/preto', { name, ...options });
  return { ...mapPretoKey(r), api_key: r.api_key };
}

export async function revokeApiKey(keyId: string): Promise<void> {
  return http.delete<void>(`/keys/preto/${keyId}`);
}

function mapProviderKey(r: any): ProviderKey {
  return {
    id: String(r.id),
    workspace_id: '',
    provider: r.provider,
    name: r.name,
    key_preview: r.hint ? `...${r.hint}` : '****',
    status: r.is_active ? 'active' : 'invalid',
    created_at: r.created_at,
  };
}

// Provider keys (OpenAI, Anthropic)
export async function getProviderKeys(): Promise<ProviderKey[]> {
  const keys = await http.get<any[]>('/keys/provider');
  return keys.map(mapProviderKey);
}

export async function createProviderKey(data: {
  provider: string;
  name: string;
  api_key: string;
}): Promise<ProviderKey> {
  const r = await http.post<any>('/keys/provider', data);
  return mapProviderKey(r);
}

export async function testProviderKey(keyId: string): Promise<{ valid: boolean }> {
  return http.post<{ valid: boolean }>(`/keys/provider/${keyId}/test`);
}

export async function deleteProviderKey(keyId: string): Promise<void> {
  return http.delete<void>(`/keys/provider/${keyId}`);
}

// ============================================================================
// REQUEST/LOGS OPERATIONS
// ============================================================================

export async function getRequests(params: {
  offset?: number;
  limit?: number;
  model?: string;
  feature?: string;
  user_id?: string;
  environment?: string;
  status_code?: number;
  cost_min?: number;
  cost_max?: number;
  start_date?: string;
  end_date?: string;
  search?: string;
}): Promise<PaginatedResponse<Request>> {
  const response = await http.get<{
    logs: Request[];
    total: number;
    limit: number;
    offset: number;
  }>('/logs', { params });

  // Transform backend response to frontend PaginatedResponse format
  const limit = params.limit || 50;
  const offset = params.offset || 0;
  const page = Math.floor(offset / limit) + 1;
  const total_pages = Math.ceil(response.total / limit);

  return {
    items: response.logs.map((log: any) => ({
      id: log.request_id,
      workspace_id: log.workspace_id ?? '',
      timestamp: log.timestamp,
      provider: log.provider,
      model: log.model,
      input_tokens: log.prompt_tokens,
      output_tokens: log.completion_tokens,
      cost: (log.total_cost_cents || 0) / 100,
      feature: log.feature,
      user_id: log.end_user_id,
      environment: log.environment,
      status: log.status_code,
      latency: log.latency_ms,
      prompt: log.prompt,
      completion: log.completion,
      model_requested: log.model_requested,
      model_routed: log.model_routed,
      routing_applied: log.routing_applied,
      routing_reason: log.routing_reason,
      routing_confidence: log.routing_confidence,
    })),
    total: response.total,
    page,
    page_size: limit,
    total_pages,
  };
}

export async function getRequest(requestId: string): Promise<Request> {
  const log: any = await http.get(`/logs/${requestId}`);
  return {
    id: log.request_id,
    workspace_id: log.workspace_id ?? '',
    timestamp: log.timestamp,
    provider: log.provider,
    model: log.model,
    input_tokens: log.prompt_tokens,
    output_tokens: log.completion_tokens,
    cost: (log.total_cost_cents || 0) / 100,
    feature: log.feature,
    user_id: log.end_user_id,
    environment: log.environment,
    status: log.status_code,
    latency: log.latency_ms,
    prompt: log.prompt,
    completion: log.completion,
    model_requested: log.model_requested,
    model_routed: log.model_routed,
    routing_applied: log.routing_applied,
    routing_reason: log.routing_reason,
    routing_confidence: log.routing_confidence,
  };
}

export async function getRequestCount(filters?: any): Promise<number> {
  const response = await http.get<{ count: number }>('/logs/count', { params: filters });
  return response.count;
}

export async function exportLogsCSV(filters?: any): Promise<Blob> {
  const response = await http.post('/logs/export', filters, {
    responseType: 'blob',
  });
  return response as any; // Blob type
}

// ============================================================================
// KPI/DASHBOARD OPERATIONS
// ============================================================================

export async function getKPIData(params?: {
  start_date?: string;
  end_date?: string;
  model?: string;
}): Promise<KPIData> {
  const [response, recsSummary] = await Promise.all([
    http.get<{
      kpis: {
        total_cost_cents: number;
        total_requests: number;
        total_tokens: number;
        avg_latency_ms: number;
        cost_change_percent: number;
        requests_change_percent: number;
      };
    }>('/dashboard', { params }),
    http.get<{ total_estimated_savings_cents_monthly: number }>('/recommendations/summary').catch(() => ({
      total_estimated_savings_cents_monthly: 0,
    })),
  ]);

  // Transform backend response to frontend format
  const { kpis } = response;
  const totalSpend = kpis.total_cost_cents / 100; // Convert cents to dollars
  const avgCostPerRequest = kpis.total_requests > 0
    ? totalSpend / kpis.total_requests
    : 0;

  return {
    total_spend: totalSpend,
    total_requests: kpis.total_requests,
    avg_cost_per_request: avgCostPerRequest,
    available_savings: (recsSummary.total_estimated_savings_cents_monthly || 0) / 100,
    spend_change: kpis.cost_change_percent,
    requests_change: kpis.requests_change_percent,
    avg_cost_change: 0, // TODO: Calculate month-over-month avg cost change
  };
}

// ============================================================================
// USAGE BREAKDOWN OPERATIONS
// ============================================================================

export async function getUsageByModel(params: {
  start_date?: string;
  end_date?: string;
}): Promise<UsageBreakdown[]> {
  const response = await http.get<{ trend: any[]; summary: any[] }>('/usage/by-model', { params });
  const summary = response.summary || [];
  const totalCost = summary.reduce((sum: number, item: any) => sum + (item.cost_cents || 0), 0);
  return summary.map((item: any) => ({
    name: item.model,
    provider: item.provider,
    requests: item.request_count,
    tokens: item.total_tokens,
    cost: (item.cost_cents || 0) / 100,
    percentage: totalCost > 0 ? ((item.cost_cents || 0) / totalCost) * 100 : 0,
  }));
}

export async function getUsageByProvider(params: {
  start_date?: string;
  end_date?: string;
}): Promise<UsageBreakdown[]> {
  const response = await http.get<{ breakdown: any[] }>('/usage/by-provider', { params });
  const breakdown = response.breakdown || [];
  const totalCost = breakdown.reduce((sum: number, item: any) => sum + (item.cost_cents || 0), 0);
  return breakdown.map((item: any) => ({
    name: item.provider,
    requests: item.request_count,
    tokens: item.total_tokens,
    cost: (item.cost_cents || 0) / 100,
    percentage: totalCost > 0 ? ((item.cost_cents || 0) / totalCost) * 100 : 0,
  }));
}

export async function getUsageByFeature(params: {
  start_date?: string;
  end_date?: string;
}): Promise<UsageBreakdown[]> {
  const response = await http.get<{ breakdown: any[] }>('/usage/by-feature', { params });
  const breakdown = response.breakdown || [];
  const totalCost = breakdown.reduce((sum: number, item: any) => sum + (item.cost_cents || 0), 0);
  return breakdown.map((item: any) => ({
    name: item.feature,
    requests: item.request_count,
    tokens: item.total_tokens,
    cost: (item.cost_cents || 0) / 100,
    percentage: totalCost > 0 ? ((item.cost_cents || 0) / totalCost) * 100 : 0,
  }));
}

export async function getUsageByUser(params: {
  start_date?: string;
  end_date?: string;
}): Promise<UsageBreakdown[]> {
  const response = await http.get<{ users: any[] }>('/usage/by-user', { params });
  const users = response.users || [];
  const totalCost = users.reduce((sum: number, item: any) => sum + (item.cost_cents || 0), 0);
  return users.map((item: any) => ({
    name: item.end_user_id,
    requests: item.request_count,
    tokens: item.total_tokens,
    cost: (item.cost_cents || 0) / 100,
    percentage: totalCost > 0 ? ((item.cost_cents || 0) / totalCost) * 100 : 0,
  }));
}

export async function getUsageByDay(params: {
  start_date?: string;
  end_date?: string;
}): Promise<DailySpend[]> {
  const response = await http.get<{ daily_usage: any[] }>('/usage/by-day', { params });
  // Return the daily_usage array
  return response.daily_usage || [];
}

export async function getUsageByHour(params: {
  start_date?: string;
  end_date?: string;
}): Promise<any[]> {
  const response = await http.get<{ hourly_usage: any[]; insights: string[] }>('/usage/by-hour', { params });
  // Return the hourly_usage array
  return response.hourly_usage || [];
}

export async function exportUsageCSV(params: {
  view: string;
  start_date?: string;
  end_date?: string;
}): Promise<Blob> {
  const response = await http.get('/usage/export', {
    params,
    responseType: 'blob',
  });
  return response as any; // Blob type
}

// Alias for backward compatibility
export const getDailySpend = getUsageByDay;

// Per-model daily spend pivot (for "Spend Over Time" chart)
export async function getDailySpendByModel(params: {
  start_date?: string;
  end_date?: string;
}): Promise<DailySpend[]> {
  const response = await http.get<{ trend: any[]; summary: any[] }>('/usage/by-model', { params });
  const trend = response.trend || [];
  const byDate: Record<string, Record<string, number>> = {};
  for (const row of trend) {
    if (!byDate[row.date]) byDate[row.date] = {};
    byDate[row.date][row.model] = (byDate[row.date][row.model] || 0) + (row.cost_cents || 0) / 100;
  }
  return Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, models]) => ({ date, ...models }));
}

// ============================================================================
// RECOMMENDATION OPERATIONS
// ============================================================================

const EVIDENCE_LABELS: Record<string, string> = {
  total_cacheable_requests: 'Cacheable Requests',
  unique_repeated_prompts: 'Unique Repeated Prompts',
  estimated_cache_hit_rate: 'Estimated Cache Hit Rate (%)',
  total_cacheable_cost_cents: 'Cacheable Cost',
  batchable_requests: 'Batchable Requests',
  batchable_time_windows: 'High-Traffic Time Windows',
  avg_requests_per_window: 'Avg Requests per Window',
  total_batchable_cost_cents: 'Batchable Cost',
  request_count: 'Request Count',
  avg_tokens_used: 'Avg Tokens Used',
  max_tokens_available: 'Max Tokens Available',
  utilization_percentage: 'Context Utilization (%)',
  avg_completion_tokens: 'Avg Completion Tokens',
  verbose_request_count: 'Verbose Request Count',
  avg_prompt_tokens: 'Avg Prompt Tokens',
  avg_completion_tokens_ratio: 'Avg Completion Tokens',
  prompt_to_completion_ratio: 'Prompt:Completion Ratio',
  total_prompt_cost_cents: 'Total Prompt Cost',
  template_groups: 'Template Groups',
  total_near_duplicate_requests: 'Total Near Duplicate Requests',
  total_requests: 'Total Requests',
  cluster_size: 'Cluster Size',
  cache_hit_rate: 'Cache Hit Rate',
  cache_strategy: 'Cache Strategy',
};

// Keys where a lower optimized value makes sense (costs, counts to reduce)
const REDUCIBLE_KEYS = new Set([
  'total_cost_cents', 'total_cacheable_cost_cents', 'total_batchable_cost_cents',
  'total_prompt_cost_cents', 'total_near_duplicate_requests', 'total_requests',
  'request_count', 'verbose_request_count', 'batchable_requests',
]);

// Keys that are descriptive / non-numeric — no optimized value applies
const NON_OPTIMIZABLE_KEYS = new Set([
  'template_groups', 'cluster_size', 'cache_strategy', 'sample_prompt_preview',
  'batchable_time_windows', 'avg_requests_per_window', 'is_time_sensitive',
]);

function evidenceToRows(
  evidence: Record<string, any>,
  savingsPct: number = 0,
): Array<{ metric: string; current: string; optimized: string }> {
  // Skip complex nested objects (clusters array, etc.)
  const entries = Object.entries(evidence).filter(
    ([, v]) => typeof v !== 'object' || v === null,
  );

  return entries.map(([key, value]) => {
    const label = EVIDENCE_LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    let current: string;
    if (key.endsWith('_cents')) {
      current = `$${((value as number) / 100).toFixed(4)}`;
    } else if (typeof value === 'number') {
      current = value.toLocaleString();
    } else {
      current = String(value);
    }

    // Compute optimized value for reducible numeric metrics
    let optimized = '—';
    if (!NON_OPTIMIZABLE_KEYS.has(key) && savingsPct > 0 && typeof value === 'number') {
      const reduction = savingsPct / 100;
      if (REDUCIBLE_KEYS.has(key)) {
        const optimizedVal = value * (1 - reduction);
        if (key.endsWith('_cents')) {
          optimized = `$${(optimizedVal / 100).toFixed(4)}`;
        } else {
          optimized = Math.round(optimizedVal).toLocaleString();
        }
      }
    }
    // Show target hit rate for cache_hit_rate
    if (key === 'cache_hit_rate' && typeof value === 'number') {
      optimized = `${(value * 100).toFixed(0)}%`;
      current = `0%`;
    }

    return { metric: label, current, optimized };
  });
}

function mapRec(rec: any): Recommendation {
  const evidence = rec.evidence || {};
  const affected_requests =
    evidence.request_count ??
    evidence.verbose_request_count ??
    evidence.total_cacheable_requests ??
    evidence.batchable_requests ??
    evidence.total_near_duplicate_requests ??
    evidence.total_requests ??
    0;
  const savingsPct = rec.estimated_savings_percentage || 0;
  return {
    id: rec.id,
    workspace_id: '',
    type: rec.type,
    severity: savingsPct >= 50 ? 'high' : savingsPct >= 20 ? 'medium' : 'low',
    title: rec.title,
    description: rec.description,
    monthly_savings: (rec.estimated_savings_cents_monthly || 0) / 100,
    affected_requests,
    effort: rec.implementation_difficulty || 'medium',
    risk_level: 'low',
    status: rec.status,
    remind_at: rec.remind_at || undefined,
    created_at: rec.created_at,
    implementation_guide: rec.implementation_guide,
    evidence: evidenceToRows(evidence, savingsPct),
    raw_evidence: evidence,
  } as any;
}

export async function getRecommendations(status?: string): Promise<Recommendation[]> {
  const recs = await http.get<any[]>('/recommendations', {
    params: status ? { status } : undefined,
  });
  return recs.map(mapRec);
}

export async function getRecommendation(id: string): Promise<Recommendation> {
  const rec: any = await http.get(`/recommendations/${id}`);
  return mapRec(rec);
}

export async function updateRecommendationStatus(
  id: string,
  newStatus: string,
  data?: any
): Promise<Recommendation> {
  switch (newStatus) {
    case 'implemented':
      return http.post<Recommendation>(`/recommendations/${id}/implement`);
    case 'dismissed':
      return http.post<Recommendation>(`/recommendations/${id}/dismiss`, {
        reason: data?.dismissed_reason || data?.reason || null,
      });
    case 'snoozed':
      return http.post<Recommendation>(`/recommendations/${id}/snooze`, {
        remind_at: data?.remind_at || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      });
    default:
      return http.post<Recommendation>(`/recommendations/${id}/implement`);
  }
}

export async function generateRecommendations(): Promise<{ message: string; count: number }> {
  const res = await http.post<{ recommendations_created: number; recommendation_ids: number[] }>(
    '/recommendations/generate',
    { lookback_days: 30 }
  );
  return { message: 'ok', count: res.recommendations_created };
}

export async function getRecommendationsSummary(): Promise<{
  active_count: number;
  total_savings: number;
}> {
  const res = await http.get<{
    active_recommendations: number;
    total_estimated_savings_cents_monthly: number;
  }>('/recommendations/summary');
  return {
    active_count: res.active_recommendations,
    total_savings: (res.total_estimated_savings_cents_monthly || 0) / 100,
  };
}

// ============================================================================
// ALERT OPERATIONS
// ============================================================================

function mapAlertRule(r: any): Alert {
  const tc = r.threshold_config || {};
  const threshold = tc.threshold ?? tc.amount ?? tc.value ?? tc.limit ?? 0;
  const channels: Array<{ type: string; value: string }> = (r.channels || []).map((c: string) => ({
    type: c,
    value: c === 'email' ? (r.email_recipients?.[0] || '') : c === 'slack' ? (r.slack_webhook_url || '') : (r.webhook_url || ''),
  }));
  return {
    id: String(r.id),
    workspace_id: '',
    name: r.name,
    type: r.type,
    threshold,
    severity: tc.severity || 'warning',
    status: r.is_active ? 'active' : 'inactive',
    notification_channels: channels,
    created_at: r.created_at,
  } as Alert;
}

export async function getAlerts(): Promise<Alert[]> {
  const rules = await http.get<any[]>('/alerts/rules');
  return rules.map(mapAlertRule);
}

export async function getAlert(id: string): Promise<Alert> {
  const r = await http.get<any>(`/alerts/rules/${id}`);
  return mapAlertRule(r);
}

export async function createAlert(data: Partial<Alert>): Promise<Alert> {
  const payload = {
    name: data.name,
    type: data.type,
    threshold_config: { budget_cents: data.threshold, period: 'monthly' },
    channels: (data.notification_channels || []).map((c: any) => c.type),
    email_recipients: (data.notification_channels || []).filter((c: any) => c.type === 'email').map((c: any) => c.value),
    is_active: data.status === 'active',
  };
  const r = await http.post<any>('/alerts/rules', payload);
  return mapAlertRule(r);
}

export async function updateAlert(id: string, data: Partial<Alert>): Promise<Alert> {
  const payload: any = {};
  if (data.name !== undefined) payload.name = data.name;
  if (data.threshold !== undefined) payload.threshold_config = { budget_cents: data.threshold, period: 'monthly' };
  if (data.status !== undefined) payload.is_active = data.status === 'active';
  if (data.notification_channels !== undefined) {
    payload.channels = data.notification_channels.map((c: any) => c.type);
    payload.email_recipients = data.notification_channels.filter((c: any) => c.type === 'email').map((c: any) => c.value);
  }
  const r = await http.patch<any>(`/alerts/rules/${id}`, payload);
  return mapAlertRule(r);
}

export async function deleteAlert(id: string): Promise<void> {
  return http.delete<void>(`/alerts/rules/${id}`);
}

export async function getAlertHistory(params?: {
  offset?: number;
  limit?: number;
}): Promise<PaginatedResponse<AlertHistory>> {
  const response = await http.get<{
    events: any[];
    total: number;
    limit: number;
    offset: number;
  }>('/alerts/events', { params });

  const limit = params?.limit || 10;
  const offset = params?.offset || 0;
  const page = Math.floor(offset / limit) + 1;
  const total_pages = Math.ceil(response.total / limit);

  return {
    items: (response.events || []).map((e: any) => ({
      id: String(e.id),
      alert_id: String(e.alert_rule_id || ''),
      workspace_id: '',
      triggered_at: e.created_at,
      severity: e.severity,
      message: e.message || e.title,
      acknowledged: e.acknowledged,
    })),
    total: response.total,
    page,
    page_size: limit,
    total_pages,
  };
}

export async function acknowledgeAlert(eventId: string): Promise<void> {
  return http.post<void>(`/alerts/events/${eventId}/acknowledge`);
}

// ============================================================================
// TEAM/INVITATION OPERATIONS
// ============================================================================

export async function getTeamInvitations(): Promise<TeamInvitation[]> {
  return http.get<TeamInvitation[]>('/team/invitations');
}

export async function createTeamInvitation(data: {
  email: string;
  role: UserRole;
}): Promise<TeamInvitation> {
  return http.post<TeamInvitation>('/team/invitations', data);
}

export async function deleteTeamInvitation(id: string): Promise<void> {
  return http.delete<void>(`/team/invitations/${id}`);
}

export async function getTeamMembers(): Promise<Profile[]> {
  return http.get<Profile[]>('/team');
}

export async function removeTeamMember(memberId: string): Promise<void> {
  return http.delete<void>(`/team/${memberId}`);
}

export async function updateTeamMemberRole(
  memberId: string,
  role: UserRole
): Promise<Profile> {
  return http.patch<Profile>(`/team/${memberId}`, { role });
}

export async function getInviteLink(): Promise<{
  token: string;
  url: string;
  expires_at: string;
  max_uses: number;
  role: UserRole;
}> {
  return http.get('/team/invite-link');
}

export async function createInviteLink(data: {
  expires_in_days: number;
  max_uses: number;
  role: UserRole;
}): Promise<{
  token: string;
  url: string;
  expires_at: string;
}> {
  return http.post('/team/invite-link', data);
}

export async function revokeInviteLink(): Promise<void> {
  return http.delete('/team/invite-link');
}

export async function transferOwnership(newOwnerId: string): Promise<void> {
  return http.post('/team/transfer-ownership', { new_owner_id: newOwnerId });
}

// ============================================================================
// ONBOARDING OPERATIONS
// ============================================================================

export async function getOnboardingStatus(): Promise<{
  completed: boolean;
  api_key_hint: string;
  first_request_received: boolean;
}> {
  return http.get('/onboarding/status');
}

export async function checkFirstRequest(): Promise<{
  has_request: boolean;
  details: {
    timestamp: string;
    model: string;
    feature: string;
    total_tokens: number;
    total_cost_cents: number;
  } | null;
}> {
  return http.get('/onboarding/check-first-request');
}

export async function completeOnboarding(): Promise<void> {
  return http.post('/onboarding/complete');
}

// ============================================================================
// NOTIFICATIONS OPERATIONS
// ============================================================================

export async function getUnreadCount(): Promise<{ count: number }> {
  return http.get('/notifications/unread-count');
}

export async function getRecentNotifications(limit: number = 5): Promise<any[]> {
  return http.get('/notifications/recent', { params: { limit } });
}

export async function acknowledgeNotification(id: string): Promise<void> {
  return http.post(`/notifications/${id}/acknowledge`);
}

export async function acknowledgeAllNotifications(): Promise<void> {
  return http.post('/notifications/acknowledge-all');
}

// ============================================================================
// SETTINGS OPERATIONS
// ============================================================================

export async function getPrivacySettings(): Promise<{
  log_prompts: boolean;
  log_completions: boolean;
}> {
  return http.get('/settings/privacy');
}

export async function updatePrivacySettings(data: {
  log_prompts?: boolean;
  log_completions?: boolean;
}): Promise<void> {
  return http.patch('/settings/privacy', data);
}

export async function requestDataExport(): Promise<{ message: string }> {
  return http.post('/settings/privacy/export-all');
}

// ============================================================================
// BILLING OPERATIONS
// ============================================================================

export interface PlanInfo {
  tier: string;
  name: string;
  price: number;
  max_requests: number;
  max_members: number;
  data_retention_days: number;
  support_level: string;
}

export interface PlansResponse {
  currency: string;
  checkout_enabled: boolean;
  plans: PlanInfo[];
}

export async function getPlans(country: string = ''): Promise<PlansResponse> {
  const params = country ? `?country=${country}` : '';
  return http.get(`/billing/plans${params}`);
}

export interface ContactRequest {
  name: string;
  email: string;
  company: string;
  plan: string;
  message: string;
}

export async function submitContactRequest(data: ContactRequest): Promise<{ status: string; message: string }> {
  return http.post('/billing/contact', data);
}

export async function getBillingInfo(): Promise<{
  plan: string;
  usage: number;
  limit: number;
  seats: number;
  seat_limit: number;
  subscription?: {
    subscription_id: string;
    provider: string;
    status: string;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
  } | null;
  razorpay_customer_id?: string | null;
}> {
  return http.get('/billing');
}

export async function createCheckoutSession(plan: string): Promise<{
  checkout_url: string;
}> {
  return http.post('/billing/checkout', { plan });
}

export async function downgradePlan(plan: string): Promise<void> {
  return http.post('/billing/downgrade', { plan });
}

export async function cancelScheduledDowngrade(): Promise<void> {
  return http.post('/billing/downgrade/cancel', {});
}

export async function getCustomerPortal(): Promise<{ portal_url: string }> {
  return http.get('/billing/portal');
}

export async function getInvoices(): Promise<any[]> {
  return http.get('/billing/invoices');
}

// ============================================================================
// BUDGET OPERATIONS
// ============================================================================

export interface BudgetStatus {
  enforcement_mode: 'none' | 'soft' | 'hard';
  monthly_spend_cap: number | null;
  current_month_spend_usd: number;
}

export async function getBudgetSettings(): Promise<BudgetStatus> {
  return http.get<BudgetStatus>('/settings/budget');
}

export async function updateBudgetSettings(data: {
  enforcement_mode: string;
  monthly_spend_cap: number | null;
}): Promise<BudgetStatus> {
  return http.put<BudgetStatus>('/settings/budget', data);
}

// ============================================================================
// ROUTING OPERATIONS
// ============================================================================

export interface RoutingConfig {
  enabled: boolean;
  dry_run: boolean;
  dry_run_override: boolean;
  confidence_threshold: number;
  mode: string;
  paused_reason: string | null;
  simulation_ready: boolean;
}

export interface RoutingRule {
  id: number;
  name: string;
  priority: number;
  max_tokens: number | null;
  min_tokens: number | null;
  target_model: string;
  target_provider: string;
  is_active: boolean;
  is_builtin: boolean;
  description: string | null;
}

export async function getRoutingConfig(): Promise<RoutingConfig> {
  return http.get<RoutingConfig>('/routing/config');
}

export async function updateRoutingConfig(data: Partial<RoutingConfig>): Promise<RoutingConfig> {
  return http.put<RoutingConfig>('/routing/config', data);
}

export async function enableLiveRouting(): Promise<RoutingConfig> {
  return http.post<RoutingConfig>('/routing/config/enable-live');
}

export async function getDryRunSavings(): Promise<{
  simulated_requests: number;
  projected_savings_usd: number;
  baseline_cost_usd: number;
  projection_period_days: number;
}> {
  return http.get('/routing/dry-run-savings');
}

export async function getRoutingRules(): Promise<RoutingRule[]> {
  return http.get<RoutingRule[]>('/routing/rules');
}

export async function createRoutingRule(data: {
  name: string;
  max_tokens?: number | null;
  target_model: string;
  target_provider: string;
}): Promise<RoutingRule> {
  return http.post<RoutingRule>('/routing/rules', data);
}

export async function updateRoutingRule(id: number, data: Partial<RoutingRule>): Promise<RoutingRule> {
  return http.put<RoutingRule>(`/routing/rules/${id}`, data);
}

export async function deleteRoutingRule(id: number): Promise<void> {
  return http.delete<void>(`/routing/rules/${id}`);
}

// ============================================================================
// SAVINGS (Phase 1)
// ============================================================================

export interface DashboardSavings {
  total_usd: number;
  this_month_usd: number;
  routing_usd: number;
  caching_usd: number;
  recommendation_usd: number;
  routed_requests_today: number;
  last_updated: string | null;
}

export async function getDashboardSavings(): Promise<DashboardSavings> {
  return http.get<DashboardSavings>('/dashboard/savings').catch(() => ({
    total_usd: 0,
    this_month_usd: 0,
    routing_usd: 0,
    caching_usd: 0,
    recommendation_usd: 0,
    routed_requests_today: 0,
    last_updated: null,
  }));
}

// ============================================================================
// GUARDRAILS OPERATIONS (WS11)
// ============================================================================

export interface GuardrailConfig {
  pii_masking_enabled: boolean;
  blocked_topics: string[] | null;
  custom_rules_json: Record<string, unknown> | null;
}

export async function getGuardrailConfig(): Promise<GuardrailConfig> {
  return http.get<GuardrailConfig>('/guardrails/config');
}

export async function updateGuardrailConfig(data: Partial<GuardrailConfig>): Promise<GuardrailConfig> {
  return http.put<GuardrailConfig>('/guardrails/config', data);
}

// ============================================================================
// FORECASTING OPERATIONS (WS1)
// ============================================================================

export async function getForecast(days: number = 30): Promise<{
  forecast: { dates: string[]; point: number[]; lower: number[]; upper: number[] };
  training_days: number;
}> {
  return http.get(`/forecast?days=${days}`);
}

export async function getForecastAnomalies(): Promise<{
  anomalies: Array<{ date: string; cost: number; expected: number; deviation: number; type: string }>;
}> {
  return http.get('/forecast/anomalies');
}

export async function getBudgetProjection(): Promise<{
  exhaustion_date: string | null;
  projected_monthly_spend: number | null;
  budget_usd: number | null;
  days_remaining: number | null;
}> {
  return http.get('/forecast/budget-projection');
}

// ============================================================================
// COMPARISON OPERATIONS (WS2)
// ============================================================================

export async function getProviderComparison(): Promise<{
  models: Array<{
    current_model: string;
    current_provider: string;
    current_cost_cents: number;
    request_count: number;
    alternatives: Array<{
      provider: string;
      model: string;
      hypothetical_cost_cents: number;
      savings_cents: number;
      savings_percentage: number;
    }>;
  }>;
  total_current_cost_cents: number;
  best_savings_cents: number;
}> {
  return http.get('/comparison/providers');
}

export async function getWhatIfAnalysis(targetProvider: string): Promise<{
  target_provider: string;
  current_cost_cents: number;
  projected_cost_cents: number;
  savings_cents: number;
  savings_percentage: number;
  model_mappings: Array<{
    from_model: string;
    to_model: string;
    request_count: number;
    cost_delta_cents: number;
  }>;
}> {
  return http.get(`/comparison/what-if?target_provider=${encodeURIComponent(targetProvider)}`);
}

// ============================================================================
// CACHE CONFIGURATION OPERATIONS (WS7)
// ============================================================================

export interface CacheConfig {
  enabled: boolean;
  ttl_seconds: number;
  max_entry_size_bytes: number;
  excluded_models: string[];
  semantic_enabled: boolean;
  similarity_threshold: number;
}

export interface CacheStats {
  total_requests: number;
  cache_hits: number;
  cache_misses: number;
  hit_rate: number;
  estimated_savings_usd: number;
}

export async function getCacheConfig(): Promise<CacheConfig> {
  return http.get<CacheConfig>('/settings/cache');
}

export async function updateCacheConfig(data: Partial<CacheConfig>): Promise<CacheConfig> {
  return http.put<CacheConfig>('/settings/cache', data);
}

export async function getCacheStats(): Promise<CacheStats> {
  return http.get<CacheStats>('/settings/cache/stats');
}

// ============================================================================
// AGENT RUN OPERATIONS (Phase 2 ICP)
// ============================================================================

import type {
  AgentRunListResponse,
  AgentRunStatsResponse,
  AgentRunSummary,
  RoutingPreset,
} from '@/types';

export async function getAgentRuns(params: {
  start_date?: string;
  end_date?: string;
  feature_tag?: string;
  page?: number;
  page_size?: number;
}): Promise<AgentRunListResponse> {
  return http.get<AgentRunListResponse>('/usage/agent-runs', { params });
}

export async function getAgentRunDetail(runId: string): Promise<{
  summary: AgentRunSummary;
  requests: Record<string, unknown>[];
}> {
  return http.get(`/usage/agent-runs/${runId}`);
}

export async function getAgentRunStats(params: {
  start_date?: string;
  end_date?: string;
  feature_tag?: string;
}): Promise<AgentRunStatsResponse> {
  return http.get<AgentRunStatsResponse>('/usage/agent-runs/stats', { params });
}

// ============================================================================
// ROUTING PRESET OPERATIONS (Phase 2 ICP)
// ============================================================================

export async function getRoutingPresets(): Promise<{ presets: RoutingPreset[] }> {
  return http.get('/routing/presets');
}

export async function applyRoutingPreset(presetId: string): Promise<{
  preset_id: string;
  rules_created: number;
  message: string;
}> {
  return http.post(`/routing/presets/${presetId}/apply`);
}
