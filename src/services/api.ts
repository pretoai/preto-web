// API Service Layer for Preto.ai
// This layer provides a clean interface to swap between mock data and real backend API

import { API_CONFIG } from '@/config/api';
import { MockDataService } from './mockData';
import * as RealAPI from './realApi';

// Determine which service to use based on environment
const USE_MOCK = API_CONFIG.useMockData;

// Log which mode we're in (dev only)
if (API_CONFIG.enableLogging) {
  console.log(`[API] Using ${USE_MOCK ? 'MOCK' : 'REAL'} data mode`);
}

// ============================================================================
// PROFILE OPERATIONS
// ============================================================================
export const getProfile = USE_MOCK
  ? MockDataService.getProfile.bind(MockDataService)
  : RealAPI.getProfile;

export const getWorkspaceProfiles = USE_MOCK
  ? MockDataService.getWorkspaceProfiles.bind(MockDataService)
  : RealAPI.getWorkspaceProfiles;

export const updateProfileRole = USE_MOCK
  ? MockDataService.updateProfileRole.bind(MockDataService)
  : RealAPI.updateProfileRole;

// ============================================================================
// WORKSPACE OPERATIONS
// ============================================================================
export const getWorkspace = USE_MOCK
  ? MockDataService.getWorkspace.bind(MockDataService)
  : RealAPI.getWorkspace;

export const updateWorkspace = USE_MOCK
  ? MockDataService.updateWorkspace.bind(MockDataService)
  : RealAPI.updateWorkspace;

export const getWorkspaces = USE_MOCK
  ? async () => {
      const ws = await MockDataService.getWorkspace('workspace-demo-001');
      return ws ? [ws] : [];
    }
  : RealAPI.getWorkspaces;

export const createWorkspace = USE_MOCK
  ? async (name: string) => MockDataService.getWorkspace('workspace-new-001')
  : RealAPI.createWorkspace;

export const deleteWorkspace = USE_MOCK
  ? async () => {}
  : RealAPI.deleteWorkspace;

export const cancelWorkspaceDeletion = USE_MOCK
  ? async () => {}
  : RealAPI.cancelWorkspaceDeletion;

// ============================================================================
// API KEYS OPERATIONS
// ============================================================================
export const getApiKeys = USE_MOCK
  ? MockDataService.getApiKeys.bind(MockDataService)
  : RealAPI.getApiKeys;

export const createApiKey = USE_MOCK
  ? MockDataService.createApiKey.bind(MockDataService)
  : RealAPI.createApiKey;

export const revokeApiKey = USE_MOCK
  ? MockDataService.revokeApiKey.bind(MockDataService)
  : RealAPI.revokeApiKey;

export const getProviderKeys = USE_MOCK
  ? async () => []
  : RealAPI.getProviderKeys;

export const createProviderKey = USE_MOCK
  ? async (data: any) => ({ id: 'mock-provider-key', ...data })
  : RealAPI.createProviderKey;

export const testProviderKey = USE_MOCK
  ? async () => ({ valid: true })
  : RealAPI.testProviderKey;

export const deleteProviderKey = USE_MOCK
  ? async () => {}
  : RealAPI.deleteProviderKey;

// ============================================================================
// REQUEST/LOGS OPERATIONS
// ============================================================================
export const getRequests = USE_MOCK
  ? MockDataService.getRequests.bind(MockDataService)
  : RealAPI.getRequests;

export const getRequest = USE_MOCK
  ? MockDataService.getRequest.bind(MockDataService)
  : RealAPI.getRequest;

export const getRequestCount = USE_MOCK
  ? MockDataService.getRequestCount.bind(MockDataService)
  : RealAPI.getRequestCount;

export const getRequestTrace = USE_MOCK
  ? async (requestId: string, includeOriginalPrompt = false) => {
      const { MOCK_TRACE } = await import('@/mocks/mockTraceData');
      return MOCK_TRACE;
    }
  : RealAPI.getRequestTrace;

export const exportLogsCSV = USE_MOCK
  ? async () => new Blob(['mock,csv,data'], { type: 'text/csv' })
  : RealAPI.exportLogsCSV;

// ============================================================================
// KPI/DASHBOARD OPERATIONS
// ============================================================================
export const getKPIData = USE_MOCK
  ? MockDataService.getKPIData.bind(MockDataService)
  : RealAPI.getKPIData;

export const getDashboardSavings = USE_MOCK
  ? async () => ({ total_usd: 0, this_month_usd: 0, routing_usd: 0, caching_usd: 0, recommendation_usd: 0, routed_requests_today: 0, last_updated: null })
  : RealAPI.getDashboardSavings;

// ============================================================================
// USAGE BREAKDOWN OPERATIONS
// ============================================================================
export const getUsageByModel = USE_MOCK
  ? MockDataService.getUsageByModel.bind(MockDataService)
  : RealAPI.getUsageByModel;

export const getUsageByProvider = USE_MOCK
  ? async () => []
  : RealAPI.getUsageByProvider;

export const getUsageByFeature = USE_MOCK
  ? MockDataService.getUsageByFeature.bind(MockDataService)
  : RealAPI.getUsageByFeature;

export const getUsageByUser = USE_MOCK
  ? async () => []
  : RealAPI.getUsageByUser;

export const getUsageByDay = USE_MOCK
  ? MockDataService.getDailySpend.bind(MockDataService)
  : RealAPI.getUsageByDay;

export const getUsageByHour = USE_MOCK
  ? async () => []
  : RealAPI.getUsageByHour;

export const exportUsageCSV = USE_MOCK
  ? async () => new Blob(['mock,usage,csv'], { type: 'text/csv' })
  : RealAPI.exportUsageCSV;

// Alias for backward compatibility
export const getDailySpend = getUsageByDay;

export const getDailySpendByModel = USE_MOCK
  ? async (_params?: any) => []
  : RealAPI.getDailySpendByModel;

// ============================================================================
// RECOMMENDATION OPERATIONS
// ============================================================================
export const getRecommendations = USE_MOCK
  ? MockDataService.getRecommendations.bind(MockDataService)
  : RealAPI.getRecommendations;

export const getRecommendation = USE_MOCK
  ? MockDataService.getRecommendation.bind(MockDataService)
  : RealAPI.getRecommendation;

export const updateRecommendationStatus = USE_MOCK
  ? MockDataService.updateRecommendationStatus.bind(MockDataService)
  : RealAPI.updateRecommendationStatus;

export const generateRecommendations = USE_MOCK
  ? async () => ({ message: 'Generated', count: 5 })
  : RealAPI.generateRecommendations;

export const getRecommendationsSummary = USE_MOCK
  ? async () => ({ active_count: 12, total_savings: 3250 })
  : RealAPI.getRecommendationsSummary;

// These are pure utility functions (no mock needed — they only build filters / call real /logs)
export const buildLogsFilter = RealAPI.buildLogsFilter;
export const getAffectedRequests = RealAPI.getAffectedRequests;
export const getLogFilterOptions = RealAPI.getLogFilterOptions;

// Phase B analytics — always hit real API (no mock variant)
export const getRecommendationTrend = RealAPI.getRecommendationTrend;
export const getRecommendationBreakdown = RealAPI.getRecommendationBreakdown;
export const getRecommendationTracking = RealAPI.getRecommendationTracking;
export type { TrendPoint, TrendResponse, BreakdownRow, BreakdownResponse, TrackingPoint, TrackingResponse } from './realApi';

// ============================================================================
// ALERT OPERATIONS
// ============================================================================
export const getAlerts = USE_MOCK
  ? MockDataService.getAlerts.bind(MockDataService)
  : RealAPI.getAlerts;

export const getAlert = USE_MOCK
  ? MockDataService.getAlert.bind(MockDataService)
  : RealAPI.getAlert;

export const createAlert = USE_MOCK
  ? MockDataService.createAlert.bind(MockDataService)
  : RealAPI.createAlert;

export const updateAlert = USE_MOCK
  ? MockDataService.updateAlert.bind(MockDataService)
  : RealAPI.updateAlert;

export const deleteAlert = USE_MOCK
  ? MockDataService.deleteAlert.bind(MockDataService)
  : RealAPI.deleteAlert;

export const getAlertHistory = USE_MOCK
  ? MockDataService.getAlertHistory.bind(MockDataService)
  : RealAPI.getAlertHistory;

export const acknowledgeAlert = USE_MOCK
  ? async () => {}
  : RealAPI.acknowledgeAlert;

// ============================================================================
// TEAM/INVITATION OPERATIONS
// ============================================================================
export const getTeamInvitations = USE_MOCK
  ? MockDataService.getTeamInvitations.bind(MockDataService)
  : RealAPI.getTeamInvitations;

export const createTeamInvitation = USE_MOCK
  ? MockDataService.createTeamInvitation.bind(MockDataService)
  : RealAPI.createTeamInvitation;

export const deleteTeamInvitation = USE_MOCK
  ? MockDataService.deleteTeamInvitation.bind(MockDataService)
  : RealAPI.deleteTeamInvitation;

export const getTeamMembers = USE_MOCK
  ? async () => MockDataService.getWorkspaceProfiles('workspace-demo-001')
  : RealAPI.getTeamMembers;

export const removeTeamMember = USE_MOCK
  ? async () => {}
  : RealAPI.removeTeamMember;

export const updateTeamMemberRole = USE_MOCK
  ? MockDataService.updateProfileRole.bind(MockDataService)
  : RealAPI.updateTeamMemberRole;

export const getInviteLink = USE_MOCK
  ? async () => ({
      token: 'mock-invite-token',
      url: 'https://app.preto.ai/signup?invite=mock-invite-token',
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      max_uses: 100,
      role: 'viewer' as const,
    })
  : RealAPI.getInviteLink;

export const createInviteLink = USE_MOCK
  ? async () => ({
      token: 'mock-new-invite-token',
      url: 'https://app.preto.ai/signup?invite=mock-new-invite-token',
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    })
  : RealAPI.createInviteLink;

export const revokeInviteLink = USE_MOCK
  ? async () => {}
  : RealAPI.revokeInviteLink;

export const acceptInviteLink = USE_MOCK
  ? async (_token: string) => ({ workspace_id: 'mock-ws', workspace_name: 'Mock Workspace', role: 'viewer' })
  : RealAPI.acceptInviteLink;

export const transferOwnership = USE_MOCK
  ? async () => {}
  : RealAPI.transferOwnership;

// ============================================================================
// ONBOARDING OPERATIONS
// ============================================================================
export const getOnboardingStatus = USE_MOCK
  ? async () => ({
      completed: false,
      api_key_hint: 'pk_test_...demo',
      first_request_received: false,
    })
  : RealAPI.getOnboardingStatus;

export const checkFirstRequest = USE_MOCK
  ? async () => ({ received: false })
  : RealAPI.checkFirstRequest;

export const completeOnboarding = USE_MOCK
  ? async () => {}
  : RealAPI.completeOnboarding;

// ============================================================================
// NOTIFICATIONS OPERATIONS
// ============================================================================
export const getUnreadCount = USE_MOCK
  ? async () => ({ count: 3 })
  : RealAPI.getUnreadCount;

export const getRecentNotifications = USE_MOCK
  ? async () => []
  : RealAPI.getRecentNotifications;

export const acknowledgeNotification = USE_MOCK
  ? async () => {}
  : RealAPI.acknowledgeNotification;

export const acknowledgeAllNotifications = USE_MOCK
  ? async () => {}
  : RealAPI.acknowledgeAllNotifications;

export const getNotifications = USE_MOCK
  ? async () => []
  : RealAPI.getNotifications;

// ============================================================================
// SETTINGS OPERATIONS
// ============================================================================
export const getPrivacySettings = USE_MOCK
  ? async () => ({ log_prompts: true, log_completions: true })
  : RealAPI.getPrivacySettings;

export const updatePrivacySettings = USE_MOCK
  ? async () => {}
  : RealAPI.updatePrivacySettings;

export const requestDataExport = USE_MOCK
  ? async () => ({ message: 'Export requested' })
  : RealAPI.requestDataExport;

// ============================================================================
// BILLING OPERATIONS
// ============================================================================
export const getPlans = USE_MOCK
  ? async (_country?: string): Promise<RealAPI.PlansResponse> => ({
      currency: 'INR',
      checkout_enabled: true,
      plans: [
        { tier: 'free', name: 'Free', price: 0, max_requests: 10000, max_members: 1, data_retention_days: 30, support_level: 'community' },
        { tier: 'pro', name: 'Pro', price: 3999, max_requests: 250000, max_members: 5, data_retention_days: 90, support_level: 'email' },
        { tier: 'business', name: 'Business', price: 15999, max_requests: 2000000, max_members: -1, data_retention_days: 365, support_level: 'priority' },
        { tier: 'scale', name: 'Scale', price: 79999, max_requests: 10000000, max_members: -1, data_retention_days: 730, support_level: 'priority' },
      ],
    })
  : RealAPI.getPlans;

export const submitContactRequest = USE_MOCK
  ? async (_data: RealAPI.ContactRequest) => ({ status: 'sent', message: "We'll reach out to you shortly." })
  : RealAPI.submitContactRequest;

export const getBillingInfo = USE_MOCK
  ? async () => ({
      plan: 'free' as string,
      usage: 1250,
      limit: 10000,
      seats: 1,
      seat_limit: 1,
      subscription: null as null | {
        subscription_id: string;
        provider: string;
        status: string;
        current_period_end: string | null;
        cancel_at_period_end: boolean;
      },
      razorpay_customer_id: null as string | null | undefined,
    })
  : RealAPI.getBillingInfo;

export const createCheckoutSession = USE_MOCK
  ? async (_plan: string) => ({ checkout_url: 'https://checkout.razorpay.com/mock' })
  : RealAPI.createCheckoutSession;

export const downgradePlan = USE_MOCK
  ? async (_plan: string) => {}
  : RealAPI.downgradePlan;

export const cancelScheduledDowngrade = USE_MOCK
  ? async () => {}
  : RealAPI.cancelScheduledDowngrade;

export const getCustomerPortal = USE_MOCK
  ? async () => ({ portal_url: '' })
  : RealAPI.getCustomerPortal;

export const getInvoices = USE_MOCK
  ? async () => []
  : RealAPI.getInvoices;

// ============================================================================
// BUDGET OPERATIONS
// ============================================================================
export const getBudgetSettings = USE_MOCK
  ? async () => ({ enforcement_mode: 'none' as const, monthly_spend_cap: null, current_month_spend_usd: 0 })
  : RealAPI.getBudgetSettings;

export const updateBudgetSettings = USE_MOCK
  ? async () => ({ enforcement_mode: 'none' as const, monthly_spend_cap: null, current_month_spend_usd: 0 })
  : RealAPI.updateBudgetSettings;

// ============================================================================
// ROUTING OPERATIONS
// ============================================================================
export const getRoutingConfig = USE_MOCK
  ? async () => ({ enabled: false, dry_run: true, dry_run_override: true, confidence_threshold: 0.6, mode: 'rule_based', paused_reason: null, simulation_ready: false })
  : RealAPI.getRoutingConfig;

export const updateRoutingConfig = USE_MOCK
  ? async (data: any) => ({ enabled: false, dry_run: true, dry_run_override: true, confidence_threshold: 0.6, mode: 'rule_based', paused_reason: null, simulation_ready: false, ...data })
  : RealAPI.updateRoutingConfig;

export const enableLiveRouting = USE_MOCK
  ? async () => ({ enabled: true, dry_run: false, dry_run_override: false, confidence_threshold: 0.6, mode: 'rule_based', paused_reason: null, simulation_ready: false })
  : RealAPI.enableLiveRouting;

export const getDryRunSavings = USE_MOCK
  ? async () => ({ simulated_requests: 0, projected_savings_usd: 0, baseline_cost_usd: 0, projection_period_days: 0 })
  : RealAPI.getDryRunSavings;

export const getRoutingRules = USE_MOCK
  ? async () => []
  : RealAPI.getRoutingRules;

export const createRoutingRule = USE_MOCK
  ? async (data: any) => ({ id: 1, priority: 100, min_tokens: null, is_active: true, is_builtin: false, description: null, ...data })
  : RealAPI.createRoutingRule;

export const updateRoutingRule = USE_MOCK
  ? async (_id: number, data: any) => ({ id: _id, priority: 100, min_tokens: null, is_active: true, is_builtin: false, description: null, ...data })
  : RealAPI.updateRoutingRule;

export const deleteRoutingRule = USE_MOCK
  ? async () => {}
  : RealAPI.deleteRoutingRule;

export const getRoutingModels = USE_MOCK
  ? async (): Promise<Record<string, { value: string; label: string }[]>> => ({
      openai: [
        { value: "gpt-4o", label: "GPT-4o" },
        { value: "gpt-4o-mini", label: "GPT-4o Mini" },
        { value: "gpt-4-turbo", label: "GPT-4 Turbo" },
        { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
      ],
      anthropic: [
        { value: "claude-opus-4-6", label: "Claude Opus 4.6" },
        { value: "claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
        { value: "claude-haiku-4-5-20251001", label: "Claude Haiku 4.5" },
      ],
      nvidia: [
        { value: "meta/llama-3.1-70b-instruct", label: "Llama 3.1 70B Instruct" },
        { value: "meta/llama-3.1-8b-instruct", label: "Llama 3.1 8B Instruct" },
        { value: "nvidia/nemotron-4-340b-instruct", label: "Nemotron 4 340B" },
      ],
      gemini: [
        { value: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
        { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro" },
        { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
      ],
    })
  : RealAPI.getRoutingModels;

// ============================================================================
// FALLBACK ROUTING (Gap 4)
// ============================================================================
export const getFallbackConfig = USE_MOCK
  ? async () => ({ enabled: false, max_retries: 2, cooldown_ms: 100, chain: [] })
  : RealAPI.getFallbackConfig;

export const updateFallbackConfig = USE_MOCK
  ? async (_config: any) => ({ enabled: false, max_retries: 2, cooldown_ms: 100, chain: [], ..._config })
  : RealAPI.updateFallbackConfig;

export const getFallbackStats = USE_MOCK
  ? async () => ({ total_fallbacks: 0, successful_fallbacks: 0, success_rate: 0, avg_extra_latency_ms: 0, providers_used: [] })
  : RealAPI.getFallbackStats;

// ============================================================================
// GUARDRAILS OPERATIONS (WS11)
// ============================================================================
export const getGuardrailConfig = USE_MOCK
  ? async () => ({ pii_masking_enabled: false, blocked_topics: null, custom_rules_json: null, document_pii_masking_enabled: false, pii_masking_template: null, toxicity_detection_enabled: false, injection_detection_enabled: false })
  : RealAPI.getGuardrailConfig;

export const updateGuardrailConfig = USE_MOCK
  ? async (data: any) => ({ pii_masking_enabled: false, blocked_topics: null, custom_rules_json: null, document_pii_masking_enabled: false, pii_masking_template: null, toxicity_detection_enabled: false, injection_detection_enabled: false, ...data })
  : RealAPI.updateGuardrailConfig;

// ============================================================================
// PII MASKING OPERATIONS (Phase 3.1)
// ============================================================================
export const getPIIRules = USE_MOCK
  ? async () => ({ rules: [] })
  : RealAPI.getPIIRules;

export const createPIIRule = USE_MOCK
  ? async (_wsId: any, data: any) => ({ id: 1, workspace_id: 1, rule_level: data.rule_level, scope_value: data.scope_value ?? null, entity_rules: data.entity_rules, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
  : RealAPI.createPIIRule;

export const updatePIIRule = USE_MOCK
  ? async (_wsId: any, _ruleId: any, data: any) => ({ id: _ruleId, workspace_id: 1, rule_level: "workspace", scope_value: null, entity_rules: data.entity_rules, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
  : RealAPI.updatePIIRule;

export const deletePIIRule = USE_MOCK
  ? async () => {}
  : RealAPI.deletePIIRule;

export const getDocumentTypes = USE_MOCK
  ? async () => ({ document_types: [] })
  : RealAPI.getDocumentTypes;

export const createDocumentType = USE_MOCK
  ? async (data: any) => ({ id: 1, workspace_id: 1, type_key: data.type_key, display_name: data.display_name, is_predefined: false, created_at: new Date().toISOString() })
  : RealAPI.createDocumentType;

export const deleteDocumentType = USE_MOCK
  ? async () => {}
  : RealAPI.deleteDocumentType;

export const getPIIAuditLog = USE_MOCK
  ? async () => ({ rows: [], total: 0 })
  : RealAPI.getPIIAuditLog;

// ============================================================================
// FORECASTING OPERATIONS (WS1)
// ============================================================================
export const getForecast = USE_MOCK
  ? async (days: number = 30) => ({
      forecast: { dates: [], point: [], lower: [], upper: [] },
      training_days: 0,
    })
  : RealAPI.getForecast;

export const getForecastAnomalies = USE_MOCK
  ? async () => ({ anomalies: [] })
  : RealAPI.getForecastAnomalies;

export const getBudgetProjection = USE_MOCK
  ? async () => ({ exhaustion_date: null, projected_monthly_spend: null, budget_usd: null, days_remaining: null })
  : RealAPI.getBudgetProjection;

// ============================================================================
// COMPARISON OPERATIONS (WS2)
// ============================================================================
export const getProviderComparison = USE_MOCK
  ? async () => ({ models: [], total_current_cost_cents: 0, best_savings_cents: 0 })
  : RealAPI.getProviderComparison;

export const getWhatIfAnalysis = USE_MOCK
  ? async (_provider: string) => ({
      target_provider: _provider,
      current_cost_cents: 0,
      projected_cost_cents: 0,
      savings_cents: 0,
      savings_percentage: 0,
      model_mappings: [],
    })
  : RealAPI.getWhatIfAnalysis;

// ============================================================================
// CACHE CONFIGURATION OPERATIONS (WS7)
// ============================================================================
export const getCacheConfig = USE_MOCK
  ? async () => ({
      enabled: false,
      ttl_seconds: 3600,
      max_entry_size_bytes: 1048576,
      excluded_models: [],
      semantic_enabled: false,
      similarity_threshold: 0.95,
    })
  : RealAPI.getCacheConfig;

export const updateCacheConfig = USE_MOCK
  ? async (data: any) => ({
      enabled: false,
      ttl_seconds: 3600,
      max_entry_size_bytes: 1048576,
      excluded_models: [],
      semantic_enabled: false,
      similarity_threshold: 0.95,
      ...data,
    })
  : RealAPI.updateCacheConfig;

export const getCacheStats = USE_MOCK
  ? async () => ({
      total_requests: 0,
      cache_hits: 0,
      cache_misses: 0,
      hit_rate: 0,
      estimated_savings_usd: 0,
    })
  : RealAPI.getCacheStats;

export const flushCache = USE_MOCK
  ? async () => {}
  : RealAPI.flushCache;

// ============================================================================
// AGENT RUN OPERATIONS (Phase 2 ICP)
// ============================================================================
export const getAgentRuns = USE_MOCK
  ? MockDataService.getAgentRuns
  : RealAPI.getAgentRuns;

export const getAgentRunDetail = USE_MOCK
  ? MockDataService.getAgentRunDetail
  : RealAPI.getAgentRunDetail;

export const getAgentRunStats = USE_MOCK
  ? MockDataService.getAgentRunStats
  : RealAPI.getAgentRunStats;

// ============================================================================
// ROUTING PRESET OPERATIONS (Phase 2 ICP)
// ============================================================================
export const getRoutingPresets = USE_MOCK
  ? async () => ({ presets: [] })
  : RealAPI.getRoutingPresets;

export const applyRoutingPreset = USE_MOCK
  ? async (presetId: string) => ({ preset_id: presetId, rules_created: 0, message: 'Mock applied' })
  : RealAPI.applyRoutingPreset;

// ============================================================================
// DEVELOPER TOOL OPERATIONS
// ============================================================================
export const getDevOverview = USE_MOCK
  ? async () => ({ total_sessions: 0, total_cost_usd: 0, total_tokens: 0, sessions_by_tool: [] })
  : RealAPI.getDevOverview;

export const getDevSessions = USE_MOCK
  ? async () => ({ sessions: [], total: 0 })
  : RealAPI.getDevSessions;

export const getDevSessionDetail = USE_MOCK
  ? async (_sessionId: string) => null
  : RealAPI.getDevSessionDetail;

export const getDevTools = USE_MOCK
  ? async () => []
  : RealAPI.getDevTools;

export const getDevRecommendations = USE_MOCK
  ? async (_status?: string) => []
  : RealAPI.getDevRecommendations;

export const getDevDigest = USE_MOCK
  ? async () => null
  : RealAPI.getDevDigest;

export const dismissDevRecommendation = USE_MOCK
  ? async (_id: string | number, _reason?: string) => {}
  : RealAPI.dismissDevRecommendation;

export const getDevQuota = USE_MOCK
  ? async () => null
  : RealAPI.getDevQuota;

export const getDeveloperProfile = USE_MOCK
  ? async () => null
  : RealAPI.getDeveloperProfile;

export const updateDeveloperProfile = USE_MOCK
  ? async (_data: unknown) => null
  : RealAPI.updateDeveloperProfile;

export const updateDeveloperTools = USE_MOCK
  ? async (_data: unknown) => null
  : RealAPI.updateDeveloperTools;

