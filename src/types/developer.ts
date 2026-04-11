/**
 * TypeScript interfaces for the Developer Intelligence API (/api/v1/dev/*).
 */

// ---------------------------------------------------------------------------
// Developer profile
// ---------------------------------------------------------------------------

export interface DeveloperProfileResponse {
  id: number;
  user_id: number;
  workspace_id: number;
  tools_enabled: string[];
  plan_types: Record<string, string>;
  billing_modes: Record<string, string>;
  privacy_send_prompts: boolean;
  privacy_send_file_paths: boolean;
  privacy_send_commands: boolean;
  digest_enabled: boolean;
  digest_day_of_week: number;
  last_daemon_heartbeat_at: string | null;
  daemon_version: string | null;
  onboarding_mode: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeveloperProfileUpdate {
  tools_enabled?: string[];
  plan_types?: Record<string, string>;
  billing_modes?: Record<string, string>;
  privacy_send_prompts?: boolean;
  privacy_send_file_paths?: boolean;
  privacy_send_commands?: boolean;
  digest_enabled?: boolean;
  digest_day_of_week?: number;
  onboarding_mode?: string;
  onboarding_completed?: boolean;
}

export interface ToolConfigRequest {
  tool_name: string;
  plan_type?: string;
  billing_mode?: string;
  enabled?: boolean;
}

// ---------------------------------------------------------------------------
// Overview KPIs
// ---------------------------------------------------------------------------

export interface DevToolKPI {
  tool_name: string;
  sessions: number;
  cost_usd: number;
  tokens: number;
}

export interface CreditProjection {
  daily_avg_tokens: number;
  days_until_exhaustion: number | null;
  projected_exhaustion_date: string | null;
  quota_pct_used: number;
}

export interface DevOverviewResponse {
  total_sessions_week: number;
  total_cost_usd_week: number;
  total_tokens_week: number;
  active_tools: string[];
  active_recommendation_count: number;
  top_recommendation_title: string | null;
  top_recommendation_rule_code: string | null;
  quota_used_pct: number | null;
  quota_reset_date: string | null;
  tool_breakdown: DevToolKPI[];
  daily_cost_usd: Array<{ date: string; cost_usd: number }>;
  avg_efficiency_score: number | null;
  overall_cache_hit_rate: number | null;
  credit_projection: CreditProjection | null;
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export interface DevSessionListItem {
  session_id: string;
  tool_name: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  total_turns: number;
  total_tokens: number;
  total_cost_usd: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  cache_hit_rate: number;
  models_used: string[];
  plan_type: string;
  billing_mode: string;
  peak_context_tokens: number;
  efficiency_score: number | null;
  top_issues: string[];
  project: string | null;
  git_branch: string | null;
}

export interface DevTurnDetail {
  turn_number: number;
  timestamp: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  context_tokens_at_turn: number;
  files_read: string[];
  files_written: string[];
  commands_run: string[];
  is_compaction: boolean;
  cost_usd: number;
}

export interface DevSessionDetail {
  session_id: string;
  tool_name: string;
  started_at: string;
  ended_at: string | null;
  total_turns: number;
  total_cost_usd: number;
  total_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  cache_hit_rate: number;
  peak_context_tokens: number;
  models_used: string[];
  all_files_read: string[];
  all_files_written: string[];
  plan_type: string;
  billing_mode: string;
  turns: DevTurnDetail[];
}

// ---------------------------------------------------------------------------
// Tool breakdown
// ---------------------------------------------------------------------------

export interface DevToolBreakdown {
  tool_name: string;
  plan_type: string;
  billing_mode: string;
  sessions_week: number;
  sessions_month: number;
  tokens_week: number;
  tokens_month: number;
  cost_usd_week: number;
  cost_usd_month: number;
  cache_hit_rate: number;
  last_seen_at: string | null;
  is_connected: boolean;
}

// ---------------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------------

export interface DevRecommendationResponse {
  id: number;
  rule_code: string;
  rule_category: string;
  tool_name: string;
  session_id: string | null;
  title: string;
  description: string;
  severity: string;
  estimated_savings_cents_monthly: number;
  estimated_savings_label: string | null;
  evidence: Record<string, unknown>;
  status: string;
  period_start: string;
  period_end: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Digest
// ---------------------------------------------------------------------------

export interface DevDigestResponse {
  id: number;
  workspace_id: number;
  user_id: number;
  week_start: string;
  week_end: string;
  total_sessions: number;
  total_turns: number;
  total_tokens: number;
  total_cost_usd: number;
  tool_breakdown: Record<string, unknown>;
  model_breakdown: Record<string, unknown>;
  top_recommendations: Array<Record<string, unknown>>;
  quota_status: Record<string, unknown>;
  wow_change_pct: number | null;
  digest_data: Record<string, unknown>;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Quota
// ---------------------------------------------------------------------------

export interface DevQuotaToolStatus {
  tool_name: string;
  plan_type: string;
  billing_mode: string;
  estimated_monthly_budget_usd: number | null;
  spent_this_month_usd: number;
  remaining_usd: number | null;
  utilization_pct: number | null;
  days_until_reset: number | null;
  projected_overage_usd: number | null;
  on_track: boolean;
}

export interface DevQuotaResponse {
  tools: DevQuotaToolStatus[];
  billing_period_start: string;
  billing_period_end: string;
  total_spent_usd: number;
  total_budget_usd: number | null;
}
