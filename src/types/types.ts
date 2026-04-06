// Type definitions for Preto.ai

export type UserRole = 'viewer' | 'admin' | 'owner';

// User type (replaces Supabase User type)
export interface User {
  id: string;
  email: string;
  email_verified?: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  workspace_id: string;
  role: UserRole;
  created_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
  plan?: string;
  timezone: string;
  currency: string;
  weekly_report_enabled: boolean;
  weekly_report_email: string | null;
  created_at: string;
}

export interface ApiKey {
  id: string;
  name: string;
  description?: string;
  key_prefix: string;
  hint: string;
  is_active: boolean;
  created_at: string;
  last_used_at?: string;
  monthly_budget_usd?: number | null;
  tpm_limit?: number | null;
  rpm_limit?: number | null;
  allowed_models?: string[] | null;
}

export interface ProviderKey {
  id: string;
  workspace_id: string;
  provider: 'openai' | 'anthropic' | 'elevenlabs' | 'deepgram' | 'google' | 'nvidia' | 'cohere';
  name: string;
  key_preview: string;
  status: 'active' | 'invalid';
  last_tested_at?: string;
  created_at: string;
}

export interface Request {
  id: string;
  workspace_id: string;
  timestamp: string;
  provider?: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  feature?: string;
  user_id?: string;
  environment?: string;
  status: number;
  latency?: number;
  prompt?: string;
  completion?: string;
  model_requested?: string;
  model_routed?: string;
  routing_applied?: boolean;
  routing_reason?: string;
  routing_confidence?: number;
  thinking_tokens?: number;
  input_characters?: number;
  agent_run_id?: string;
  context_utilization_pct?: number;
  pii_entity_count?: number;
  pii_entities_detected?: string[];
  pii_entities_masked?: string[];
  document_type?: string;
  document_ocr_performed?: boolean;
  has_trace_data?: boolean; // true when per-stage timestamps are present (proxy ≥ migration 009)
  // Gap 3.2
  long_context_pricing_applied?: boolean;
  cache_hit?: boolean;
  fallback_applied?: boolean;
  fallback_provider?: string;
  fallback_model?: string;
  guardrail_categories?: string[];
  guardrail_status?: string;
}

export type RecommendationType =
  | 'model_downgrade'
  | 'duplicate_caching'
  | 'rate_limit_waste'
  | 'cheaper_embeddings'
  | 'prompt_optimization'
  | 'retry_storm'
  | 'token_waste'
  | 'off_peak_batch'
  | 'model_version_lag'
  | 'context_window_waste'
  | 'streaming_waste'
  | 'cross_provider_savings'
  | 'prompt_template_dedup'
  | 'embedding_dimension_reduction'
  | 'semantic_caching'
  | 'context_stuffing'
  | 'tts_model_downgrade'
  | 'tts_duplicate'
  | 'agent_run_anomaly'
  | 'gemini_flash_lite_downgrade'
  | 'gemini_batch_api_opportunity'
  | 'gemini_thinking_token_waste'
  | 'gemini_context_caching_signal'
  | 'gemini_long_context_cost';

export type RecommendationSeverity = 'high' | 'medium' | 'low';
export type RecommendationStatus = 'active' | 'implemented' | 'dismissed' | 'snoozed';

export interface Recommendation {
  id: string;
  workspace_id: string;
  type: RecommendationType;
  severity: RecommendationSeverity;
  title: string;
  description: string;
  monthly_savings: number;
  affected_requests: number;
  risk_level: string;
  effort: string;
  status: RecommendationStatus;
  savings_percentage: number;
  dismissed_reason?: string;
  remind_at?: string;
  created_at: string;
  implementation_guide?: string;
  raw_evidence?: Record<string, any>;
}

export type AlertType =
  | 'budget_threshold'
  | 'spend_spike'
  | 'daily_limit'
  | 'error_rate'
  | 'new_savings'
  | 'predictive_budget';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface Alert {
  id: string;
  workspace_id: string;
  name: string;
  type: AlertType;
  threshold?: number;
  severity: AlertSeverity;
  status: string;
  triggered_at?: string;
  acknowledged_at?: string;
  notification_channels: NotificationChannel[];
  created_at: string;
}

export interface NotificationChannel {
  type: 'email' | 'slack' | 'webhook';
  value: string;
}

// Gap 3.2: Semantic caching recommendation evidence
export interface SemanticCluster {
  representative_prompt: string;
  size: number;
  avg_similarity: number;
  total_cost: number;
  total_requests: number;
  cacheability: 'high' | 'low';
  cacheability_reason: string;
  recommended_strategy: 'exact_match' | 'semantic' | 'template';
  strategy_label: string;
}

export interface SemanticCachingEvidence {
  clusters_found: number;
  total_requests_in_clusters: number;
  estimated_cache_hit_rate: number;
  clusters: SemanticCluster[];
}

// Gap 3.2: Response cache
export interface CacheStats {
  hits: number;
  misses: number;
  hit_rate: number;
  estimated_savings: number;
}

// Gap 3.2: Fallback routing
export interface FallbackTarget {
  provider: string;
  model: string;
  priority: number;
}

export interface FallbackConfig {
  enabled: boolean;
  max_retries: number;
  cooldown_ms: number;
  chain: FallbackTarget[];
}

export interface FallbackStats {
  total_fallbacks: number;
  successful_fallbacks: number;
  success_rate: number;
  avg_extra_latency_ms: number;
  providers_used: string[];
}

// Gap 3.2: Workspace feature flags for conditional column/section visibility
export interface WorkspaceFeatureFlags {
  cache_enabled: boolean;
  cache_ttl_seconds: number;
  fallback_enabled: boolean;
  toxicity_enabled: boolean;
  injection_enabled: boolean;
}

// Gap 3.2: Dashboard model cost with long-context info
export interface DashboardModelCost {
  model: string;
  provider: string;
  cost: number;
  request_count: number;
  long_context_request_count?: number;
}

export interface AlertHistory {
  id: string;
  alert_id: string;
  workspace_id: string;
  triggered_at: string;
  severity: AlertSeverity;
  message: string;
  acknowledged: boolean;
}

export interface TeamInvitation {
  id: string;
  workspace_id: string;
  email: string;
  role: UserRole;
  status: string;
  invited_by?: string;
  created_at: string;
}

// Analytics types
export interface UsageBreakdown {
  name: string;
  requests: number;
  tokens: number;
  cost: number;
  percentage: number;
  provider?: string;
}

export interface DailySpend {
  date: string;
  [model: string]: number | string;
}

export interface KPIData {
  total_spend: number;
  total_requests: number;
  all_time_requests: number;
  avg_cost_per_request: number;
  available_savings: number;
  spend_change: number;
  requests_change: number;
  avg_cost_change: number;
}

// Filter types
export interface RequestFilters {
  model?: string[];
  feature?: string[];
  user_id?: string[];
  environment?: string[];
  status?: number[];
  cost_min?: number;
  cost_max?: number;
  date_from?: string;
  date_to?: string;
}

// Agent Run types (Phase 2 ICP)
export interface AgentRunSummary {
  agent_run_id: string;
  workspace_id: number;
  started_at: string;
  ended_at: string;
  request_count: number;
  total_cost_cents: number;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  models_used: string[];
  providers_used: string[];
  feature_tag?: string;
  duration_ms?: number;
}

export interface AgentRunStatsResponse {
  total_runs: number;
  avg_cost_cents: number;
  median_cost_cents: number;
  p95_cost_cents: number;
  avg_requests_per_run: number;
  total_cost_cents: number;
}

export interface AgentRunListResponse {
  runs: AgentRunSummary[];
  total: number;
  page: number;
  page_size: number;
}

// Routing Preset types (Phase 2 ICP)
export interface RoutingPreset {
  id: string;
  name: string;
  description: string;
  typical_savings_pct: number;
  applicable: boolean;
  matching_features: string[];
}

export type DateRange = 'today' | '7d' | '30d' | 'custom';

export interface CustomDateRange {
  from: Date;
  to: Date;
}
