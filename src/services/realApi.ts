// Real API Service Layer for Preto.ai
// All methods call actual backend endpoints

/** Infer provider name from model string when the API doesn't return it. */
function inferProviderFromModel(model: string | undefined | null): string {
  if (!model) return '';
  const m = model.toLowerCase();
  if (m.startsWith('gemini')) return 'gemini';
  if (m.startsWith('gpt-') || m.startsWith('o1') || m.startsWith('o3') || m.startsWith('text-embedding') || m.startsWith('dall-e') || m.startsWith('tts-')) return 'openai';
  if (m.startsWith('claude')) return 'anthropic';
  if (m.startsWith('meta/') || m.startsWith('mistralai/') || m.startsWith('nvidia/') || m.startsWith('llama') || m.startsWith('mixtral') || m.startsWith('nemotron')) return 'nvidia';
  return '';
}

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
import type { TraceResponse } from '@/types/trace';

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
      provider: log.provider || inferProviderFromModel(log.model),
      model: log.model,
      input_tokens: log.prompt_tokens,
      output_tokens: log.completion_tokens || (log.total_tokens > log.prompt_tokens ? log.total_tokens - log.prompt_tokens : 0),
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
      thinking_tokens: log.thinking_tokens || 0,
      has_trace_data: log.has_trace_data ?? false,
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
    thinking_tokens: log.thinking_tokens || 0,
  };
}

export async function getRequestTrace(
  requestId: string,
  includeOriginalPrompt = false,
): Promise<TraceResponse> {
  const params = includeOriginalPrompt ? { include_original_prompt: true } : {};
  return http.get<TraceResponse>(`/logs/${requestId}/trace`, { params });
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
        all_time_requests: number;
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
    all_time_requests: kpis.all_time_requests ?? 0,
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
  // Common fields
  model: 'Model',
  request_count: 'Request Count',
  total_cost_cents: 'Total Cost',
  total_requests: 'Total Requests',
  // Model downgrade / cheaper embeddings / cross-provider
  current_model: 'Current Model',
  suggested_model: 'Suggested Model',
  savings_pct: 'Savings (%)',
  risk: 'Risk Level',
  quality_note: 'Quality Note',
  avg_total_tokens: 'Avg Total Tokens',
  current_provider: 'Current Provider',
  suggested_provider: 'Suggested Provider',
  // Duplicate caching
  total_cacheable_requests: 'Cacheable Requests',
  total_cacheable_cost_cents: 'Cacheable Cost',
  unique_repeated_prompts: 'Unique Repeated Prompts',
  estimated_cache_hit_rate: 'Estimated Cache Hit Rate (%)',
  // Prompt optimization
  unique_prompt_patterns: 'Unique Prompt Patterns',
  avg_input_tokens: 'Avg Input Tokens',
  avg_output_tokens: 'Avg Output Tokens',
  // Rate limit waste
  total_429s: 'Total 429 Errors',
  avg_per_day: 'Avg Errors / Day',
  severity: 'Severity',
  lookback_days: 'Lookback Period (days)',
  // Retry storm
  retry_rate: 'Retry Rate (%)',
  retries: 'Retried Requests',
  total: 'Total Requests',
  // Token waste
  ratio: 'Input/Output Ratio',
  // Off-peak batch
  coefficient_of_variation: 'Coefficient of Variation',
  hourly_mean: 'Avg Requests/Hour',
  hourly_std_dev: 'Hourly Std Dev',
  // Model version lag
  deprecated_model: 'Deprecated Model',
  replacement_model: 'Replacement Model',
  // Context window waste
  context_window: 'Context Window',
  avg_tokens_used: 'Avg Tokens Used',
  utilization_pct: 'Utilization (%)',
  // Streaming waste
  avg_latency_ms: 'Avg Latency (ms)',
  // Prompt template dedup
  template_groups: 'Template Groups',
  total_near_duplicate_requests: 'Near-Duplicate Requests',
  // Embedding dimension reduction
  // Semantic caching (Rule 6)
  cluster_size: 'Cluster Size',
  cache_hit_rate: 'Cache Hit Rate',
  cache_strategy: 'Cache Strategy',
  is_time_sensitive: 'Time-Sensitive',
  sample_prompt_preview: 'Sample Prompt',
  // Context stuffing
  feature: 'Feature',
  avg_context_utilization_pct: 'Avg Context Utilization (%)',
  // TTS
  total_characters: 'Total Characters',
  // TTS duplicate
  unique_repeated_texts: 'Unique Repeated Texts',
  total_duplicate_requests: 'Duplicate Requests',
  total_wasted_cost_cents: 'Wasted Cost',
  // Agent run anomaly
  total_runs: 'Total Runs',
  anomaly_runs: 'Anomaly Runs',
  median_cost_cents: 'Median Cost',
  anomaly_total_cost_cents: 'Anomaly Total Cost',
  // Batch
  batchable_requests: 'Batchable Requests',
  batchable_time_windows: 'High-Traffic Time Windows',
  avg_requests_per_window: 'Avg Requests per Window',
  total_batchable_cost_cents: 'Batchable Cost',
  // Misc
  verbose_request_count: 'Verbose Request Count',
  avg_prompt_tokens: 'Avg Prompt Tokens',
  avg_completion_tokens: 'Avg Completion Tokens',
  prompt_to_completion_ratio: 'Prompt:Completion Ratio',
  total_prompt_cost_cents: 'Total Prompt Cost',
  max_tokens_available: 'Max Tokens Available',
  utilization_percentage: 'Context Utilization (%)',
  avg_completion_tokens_ratio: 'Avg Completion Tokens',
  requires_prompt_logging: 'Requires Prompt Logging',
};

// Per-type optimized value overrides. Maps evidence key → function that
// produces the optimized cell string given (currentValue, fullEvidence).
// Keys not listed here show '—'.
type OptFn = (val: any, ev: Record<string, any>) => string;
const OPTIMIZED_OVERRIDES: Record<string, Record<string, OptFn>> = {
  model_downgrade: {
    current_model: (_v, ev) => ev.suggested_model || '—',
    request_count: (v) => v.toLocaleString(), // same count, lower cost
    total_cost_cents: (v, ev) => {
      const pct = ev.savings_pct || 0;
      return `$${((v * (1 - pct / 100)) / 100).toFixed(2)}`;
    },
  },
  cheaper_embeddings: {
    current_model: (_v, ev) => ev.suggested_model || '—',
    total_cost_cents: (v, ev) => {
      const pct = ev.savings_pct || 0;
      return `$${((v * (1 - pct / 100)) / 100).toFixed(2)}`;
    },
  },
  duplicate_caching: {
    total_cacheable_requests: (v, ev) => {
      const hitRate = (ev.estimated_cache_hit_rate || 80) / 100;
      return Math.round(v * (1 - hitRate)).toLocaleString();
    },
    total_cacheable_cost_cents: (v, ev) => {
      const hitRate = (ev.estimated_cache_hit_rate || 80) / 100;
      return `$${((v * (1 - hitRate)) / 100).toFixed(2)}`;
    },
  },
  prompt_optimization: {
    avg_input_tokens: (v) => Math.round(v * 0.6).toLocaleString(),
    total_cost_cents: (v) => `$${((v * 0.72) / 100).toFixed(2)}`,
  },
  retry_storm: {
    retry_rate: () => '< 5%',
    retries: () => '~0',
  },
  rate_limit_waste: {
    total_429s: () => '~0',
    avg_per_day: () => '< 1',
  },
  token_waste: {
    ratio: () => '< 5:1',
    total_cost_cents: (v) => `$${((v * 0.65) / 100).toFixed(2)}`,
  },
  off_peak_batch: {
    total_requests: (v) => `${v.toLocaleString()} (batched)`,
    total_cost_cents: (v) => `$${((v * 0.5) / 100).toFixed(2)}`,
  },
  model_version_lag: {
    deprecated_model: (_v, ev) => ev.replacement_model || '—',
    total_cost_cents: (v) => `$${((v * 0.7) / 100).toFixed(2)}`,
  },
  context_window_waste: {
    utilization_pct: () => '> 60%',
  },
  streaming_waste: {
    avg_latency_ms: (v) => `~${Math.round(v * 0.7).toLocaleString()} ms`,
    total_cost_cents: (v) => `$${((v * 0.92) / 100).toFixed(2)}`,
  },
  prompt_template_dedup: {
    total_near_duplicate_requests: (v) => Math.round(v * 0.8).toLocaleString(),
    total_cost_cents: (v) => `$${((v * 0.8) / 100).toFixed(2)}`,
    template_groups: () => '1',
  },
  embedding_dimension_reduction: {
    current_model: (_v, ev) => ev.suggested_model || 'text-embedding-3-small',
    total_cost_cents: (v) => `$${((v * 0.08) / 100).toFixed(2)}`,
  },
  semantic_caching: {
    cache_hit_rate: (v) => `${Math.round(v * 100)}%`,
    total_requests: (v, ev) => {
      const hitRate = ev.cache_hit_rate || 0.85;
      return Math.round(v * (1 - hitRate)).toLocaleString();
    },
  },
  context_stuffing: {
    avg_context_utilization_pct: () => '< 50%',
    total_cost_cents: (v) => `$${((v * 0.7) / 100).toFixed(2)}`,
  },
  cross_provider_savings: {
    current_model: (_v, ev) => ev.suggested_model || '—',
    current_provider: (_v, ev) => ev.suggested_provider || '—',
    total_cost_cents: (v, ev) => {
      const pct = ev.savings_pct || 0;
      return `$${((v * (1 - pct / 100)) / 100).toFixed(2)}`;
    },
  },
  tts_model_downgrade: {
    current_model: (_v, ev) => ev.suggested_model || '—',
    total_cost_cents: (v) => `$${((v * 0.5) / 100).toFixed(2)}`,
  },
  tts_duplicate: {
    total_duplicate_requests: () => '~0 (cached)',
    total_wasted_cost_cents: () => '$0.00',
  },
  agent_run_anomaly: {
    anomaly_runs: () => '0',
    anomaly_total_cost_cents: () => '$0.00',
  },
};

// Keys to skip in the evidence table (nested objects, preview text, redundant)
const SKIP_KEYS = new Set([
  'clusters', 'provider_breakdown', 'models',
]);

function formatEvValue(key: string, value: any): string {
  if (key.endsWith('_cents')) return `$${((value as number) / 100).toFixed(2)}`;
  if (key === 'retry_rate' || key === 'utilization_pct' || key === 'avg_context_utilization_pct')
    return `${value}%`;
  if (key === 'cache_hit_rate' && typeof value === 'number') return `${Math.round(value * 100)}%`;
  if (key === 'is_time_sensitive') return value ? 'Yes' : 'No';
  if (key === 'requires_prompt_logging') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return String(value);
}

function evidenceToRows(
  evidence: Record<string, any>,
  recType: string = '',
): Array<{ metric: string; current: string; optimized: string }> {
  const entries = Object.entries(evidence).filter(
    ([k, v]) => !SKIP_KEYS.has(k) && (typeof v !== 'object' || v === null || typeof v === 'boolean'),
  );

  const overrides = OPTIMIZED_OVERRIDES[recType] || {};

  return entries.map(([key, value]) => {
    const label = EVIDENCE_LABELS[key] || key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const current = formatEvValue(key, value);
    const optFn = overrides[key];
    const optimized = optFn ? optFn(value, evidence) : '—';
    return { metric: label, current, optimized };
  });
}

function mapRec(rec: any): Recommendation {
  const evidence = rec.evidence || {};
  const affected_requests =
    evidence.request_count ??
    evidence.total_cacheable_requests ??
    evidence.total_near_duplicate_requests ??
    evidence.total_requests ??
    evidence.total ?? // retry_storm uses "total"
    evidence.total_duplicate_requests ??
    evidence.batchable_requests ??
    evidence.verbose_request_count ??
    evidence.total_runs ??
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
    savings_percentage: savingsPct,
    affected_requests,
    effort: rec.implementation_difficulty || 'medium',
    risk_level: 'low',
    status: rec.status,
    remind_at: rec.remind_at || undefined,
    dismissed_reason: rec.dismissal_reason || undefined,
    created_at: rec.created_at,
    implementation_guide: rec.implementation_guide,
    evidence: evidenceToRows(evidence, rec.type || ''),
    raw_evidence: evidence,
  } as any;
}

// Builds query params for /logs filtered to the requests that triggered a given recommendation.
export function buildLogsFilter(rec: Recommendation): Record<string, string | number> {
  const ev = (rec as any).raw_evidence || {};
  const model = ev.current_model || ev.model || ev.deprecated_model || undefined;
  const base: Record<string, string | number> = { limit: 5 };
  if (model) base.model = model;

  switch (rec.type) {
    case 'rate_limit_waste':
    case 'retry_storm':
      base.status_code = 429;
      break;
    case 'context_stuffing':
      if (ev.feature) { base.feature = ev.feature; delete base.model; }
      break;
    case 'duplicate_caching':
    case 'prompt_template_dedup':
      if (ev.prompt_hash) base.prompt_hash = ev.prompt_hash;
      break;
    case 'tts_model_downgrade':
    case 'tts_duplicate':
      if (ev.current_model) base.model = ev.current_model;
      break;
    default:
      break;
  }
  return base;
}

export async function getLogFilterOptions(): Promise<{ models: string[]; features: string[] }> {
  return http.get('/logs/filter-options');
}

export async function getAffectedRequests(rec: Recommendation): Promise<{ items: any[]; total: number }> {
  const params = buildLogsFilter(rec);
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  return http.get('/logs', { params: { ...params, start_date: thirtyDaysAgo, end_date: today } });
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

export async function acceptInviteLink(token: string): Promise<{
  workspace_id: string;
  workspace_name: string;
  role: string;
}> {
  return http.post(`/team/join/${token}`);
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

export async function getNotifications(limit: number = 50): Promise<any[]> {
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
// FALLBACK ROUTING (Gap 4)
// ============================================================================

export interface FallbackTargetConfig {
  id?: string;
  provider: string;
  model: string;
  priority: number;
}

export interface FallbackConfig {
  enabled: boolean;
  max_retries: number;
  cooldown_ms: number;
  chain: FallbackTargetConfig[];
}

export interface FallbackStats {
  total_fallbacks: number;
  successful_fallbacks: number;
  success_rate: number;
  avg_extra_latency_ms: number;
  providers_used: string[];
}

export async function getFallbackConfig(): Promise<FallbackConfig> {
  return http.get<FallbackConfig>('/fallback');
}

export async function updateFallbackConfig(config: FallbackConfig): Promise<FallbackConfig> {
  return http.put<FallbackConfig>('/fallback', config);
}

export async function getFallbackStats(): Promise<FallbackStats> {
  return http.get<FallbackStats>('/fallback/stats');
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
  document_pii_masking_enabled: boolean;
  pii_masking_template: string | null;
  toxicity_detection_enabled?: boolean;
  injection_detection_enabled?: boolean;
}

// ============================================================================
// PII MASKING OPERATIONS (Phase 3.1)
// ============================================================================

export interface EntityRuleConfig {
  action: 'detect_only' | 'redact' | 'hash' | 'partial_mask';
  enabled: boolean;
}

export interface PIIMaskingRule {
  id: number;
  workspace_id: number;
  rule_level: 'workspace' | 'document_type' | 'feature_tag';
  scope_value: string | null;
  entity_rules: Record<string, EntityRuleConfig>;
  created_at: string;
  updated_at: string;
}

export interface DocumentType {
  id: number;
  workspace_id: number;
  type_key: string;
  display_name: string;
  is_predefined: boolean;
  created_at: string;
}

export interface PIIAuditRow {
  request_id: string;
  timestamp: string;
  entity_type: string;
  masking_action: string;
  document_type: string | null;
  feature_tag: string | null;
}

export async function getPIIRules(workspaceId: number, level?: string, scopeValue?: string): Promise<{ rules: PIIMaskingRule[] }> {
  const params = new URLSearchParams();
  if (level) params.set('rule_level', level);
  if (scopeValue) params.set('scope_value', scopeValue);
  return http.get(`/workspaces/${workspaceId}/pii/rules?${params.toString()}`);
}

export async function createPIIRule(workspaceId: number, data: {
  rule_level: string;
  scope_value?: string | null;
  entity_rules: Record<string, EntityRuleConfig>;
}): Promise<PIIMaskingRule> {
  return http.post(`/workspaces/${workspaceId}/pii/rules`, data);
}

export async function updatePIIRule(workspaceId: number, ruleId: number, data: {
  entity_rules: Record<string, EntityRuleConfig>;
}): Promise<PIIMaskingRule> {
  return http.put(`/workspaces/${workspaceId}/pii/rules/${ruleId}`, data);
}

export async function deletePIIRule(workspaceId: number, ruleId: number): Promise<void> {
  return http.delete(`/workspaces/${workspaceId}/pii/rules/${ruleId}`);
}

export async function getDocumentTypes(workspaceId: number): Promise<{ document_types: DocumentType[] }> {
  return http.get(`/workspaces/${workspaceId}/pii/document-types`);
}

export async function createDocumentType(workspaceId: number, data: { type_key: string; display_name: string }): Promise<DocumentType> {
  return http.post(`/workspaces/${workspaceId}/pii/document-types`, data);
}

export async function deleteDocumentType(workspaceId: number, typeKey: string): Promise<void> {
  return http.delete(`/workspaces/${workspaceId}/pii/document-types/${typeKey}`);
}

export async function getPIIAuditLog(workspaceId: number, params?: {
  start_date?: string;
  end_date?: string;
  entity_type?: string;
  limit?: number;
  offset?: number;
}): Promise<{ rows: PIIAuditRow[]; total: number }> {
  const query = new URLSearchParams();
  if (params?.start_date) query.set('start_date', params.start_date);
  if (params?.end_date) query.set('end_date', params.end_date);
  if (params?.entity_type) query.set('entity_type', params.entity_type);
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.offset) query.set('offset', String(params.offset));
  return http.get(`/workspaces/${workspaceId}/pii/audit?${query.toString()}`);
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

export async function flushCache(): Promise<void> {
  await http.post<void>('/settings/cache/flush', {});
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

export async function getRoutingModels(): Promise<Record<string, { value: string; label: string }[]>> {
  return http.get('/routing/models');
}

export async function applyRoutingPreset(presetId: string): Promise<{
  preset_id: string;
  rules_created: number;
  message: string;
}> {
  return http.post(`/routing/presets/${presetId}/apply`);
}

// ---------------------------------------------------------------------------
// Phase B: Recommendation analytics
// ---------------------------------------------------------------------------

export interface TrendPoint { date: string; value: number; }
export interface TrendResponse { points: TrendPoint[]; metric_label: string; }

export interface BreakdownRow { label: string; request_count: number; cost_cents: number; pct: number; }
export interface BreakdownResponse {
  by_feature: BreakdownRow[];
  by_model: BreakdownRow[];
  by_user: BreakdownRow[];
  by_api_key: BreakdownRow[];
}

export interface TrackingPoint { date: string; value: number; period: 'before' | 'after'; }
export interface TrackingResponse {
  points: TrackingPoint[];
  implemented_at: string;
  avg_before: number;
  avg_after: number;
  metric_label: string;
}

export async function getRecommendationTrend(id: string | number, lookback_days = 30): Promise<TrendResponse> {
  return http.get(`/recommendations/${id}/trend`, { params: { lookback_days } });
}

export async function getRecommendationBreakdown(id: string | number, lookback_days = 30): Promise<BreakdownResponse> {
  return http.get(`/recommendations/${id}/breakdown`, { params: { lookback_days } });
}

export async function getRecommendationTracking(id: string | number): Promise<TrackingResponse> {
  return http.get(`/recommendations/${id}/tracking`);
}

// ---------------------------------------------------------------------------
// === DEVELOPER INTELLIGENCE ===
// ---------------------------------------------------------------------------

import type {
  DevDigestResponse,
  DevOverviewResponse,
  DevQuotaResponse,
  DevRecommendationResponse,
  DevSessionDetail,
  DevSessionListItem,
  DevToolBreakdown,
  DeveloperProfileResponse,
  DeveloperProfileUpdate,
  ToolConfigRequest,
} from '@/types/developer';

export async function getDevOverview(): Promise<DevOverviewResponse> {
  return http.get('/dev/overview');
}

export async function getDevSessions(params?: {
  tool?: string;
  days?: number;
  page?: number;
  page_size?: number;
}): Promise<DevSessionListItem[]> {
  return http.get('/dev/sessions', { params });
}

export async function getDevSessionDetail(sessionId: string): Promise<DevSessionDetail> {
  return http.get(`/dev/sessions/${sessionId}`);
}

export async function getDevTools(): Promise<DevToolBreakdown[]> {
  return http.get('/dev/tools');
}

export async function getDevRecommendations(status?: string): Promise<DevRecommendationResponse[]> {
  return http.get('/dev/recommendations', { params: status ? { status } : undefined });
}

export async function dismissDevRecommendation(
  id: number,
  reason?: string,
): Promise<void> {
  return http.post(`/dev/recommendations/${id}/dismiss`, { reason });
}

export async function getDevDigest(): Promise<DevDigestResponse> {
  return http.get('/dev/digest/latest');
}

export async function getDevQuota(): Promise<DevQuotaResponse> {
  return http.get('/dev/quota');
}

export async function getDeveloperProfile(): Promise<DeveloperProfileResponse> {
  return http.get('/dev/profile');
}

export async function updateDeveloperProfile(
  updates: DeveloperProfileUpdate,
): Promise<DeveloperProfileResponse> {
  return http.put('/dev/profile', updates);
}

export async function updateDeveloperTools(
  config: ToolConfigRequest,
): Promise<DeveloperProfileResponse> {
  return http.post('/dev/profile/tools', config);
}
