// Type definitions for Preto.ai

export type UserRole = 'viewer' | 'admin' | 'owner';

// User type (replaces Supabase User type)
export interface User {
  id: string;
  email: string;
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
  provider: 'openai' | 'anthropic';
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
  | 'embedding_dimension_reduction';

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
  dismissed_reason?: string;
  remind_at?: string;
  created_at: string;
  implementation_guide?: string;
}

export type AlertType = 
  | 'budget_threshold'
  | 'spend_spike'
  | 'daily_limit'
  | 'error_rate'
  | 'new_savings';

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
}

export interface DailySpend {
  date: string;
  [model: string]: number | string;
}

export interface KPIData {
  total_spend: number;
  total_requests: number;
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

export type DateRange = 'today' | '7d' | '30d' | 'custom';

export interface CustomDateRange {
  from: Date;
  to: Date;
}
