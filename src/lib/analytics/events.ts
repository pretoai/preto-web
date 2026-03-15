export const Events = {
  // Auth
  SIGNUP_STARTED: 'signup_started',
  SIGNUP_COMPLETED: 'signup_completed',
  SIGNUP_FAILED: 'signup_failed',
  LOGIN_STARTED: 'login_started',
  LOGIN_COMPLETED: 'login_completed',
  LOGIN_FAILED: 'login_failed',
  OAUTH_INITIATED: 'oauth_initiated',
  OAUTH_COMPLETED: 'oauth_completed',
  OAUTH_FAILED: 'oauth_failed',
  LOGOUT: 'logout',
  PASSWORD_RESET_REQUESTED: 'password_reset_requested',
  EMAIL_VERIFICATION_SENT: 'email_verification_sent',
  EMAIL_VERIFIED: 'email_verified',

  // Onboarding
  ONBOARDING_CONNECT_VIEWED: 'onboarding_connect_viewed',
  API_KEY_GENERATED: 'api_key_generated',
  PROXY_URL_COPIED: 'proxy_url_copied',
  ONBOARDING_VERIFY_VIEWED: 'onboarding_verify_viewed',
  FIRST_REQUEST_VERIFIED: 'first_request_verified',
  ONBOARDING_TAGS_VIEWED: 'onboarding_tags_viewed',
  ONBOARDING_COMPLETED: 'onboarding_completed',

  // Navigation
  PAGE_VIEWED: 'page_viewed',
  WORKSPACE_SWITCHED: 'workspace_switched',

  // Dashboard
  DASHBOARD_DATE_RANGE_CHANGED: 'dashboard_date_range_changed',
  DASHBOARD_MODEL_FILTER_CHANGED: 'dashboard_model_filter_changed',
  DASHBOARD_GENERATE_RECOMMENDATIONS_CLICKED: 'dashboard_generate_recommendations_clicked',
  DASHBOARD_REQUEST_DETAIL_OPENED: 'dashboard_request_detail_opened',

  // Usage Explorer
  USAGE_TAB_CHANGED: 'usage_tab_changed',
  USAGE_DATE_RANGE_CHANGED: 'usage_date_range_changed',
  USAGE_CSV_EXPORTED: 'usage_csv_exported',

  // Recommendations
  RECOMMENDATION_VIEWED: 'recommendation_viewed',
  RECOMMENDATION_STATUS_FILTER_CHANGED: 'recommendation_status_filter_changed',
  RECOMMENDATION_SEVERITY_FILTER_CHANGED: 'recommendation_severity_filter_changed',
  RECOMMENDATION_STATUS_UPDATED: 'recommendation_status_updated',
  RECOMMENDATIONS_GENERATED: 'recommendations_generated',

  // Request Logs
  LOGS_SEARCH_PERFORMED: 'logs_search_performed',
  LOGS_FILTER_APPLIED: 'logs_filter_applied',
  LOGS_DETAIL_OPENED: 'logs_detail_opened',
  LOGS_CSV_EXPORTED: 'logs_csv_exported',

  // Alerts
  ALERT_CREATED: 'alert_created',
  ALERT_UPDATED: 'alert_updated',
  ALERT_DELETED: 'alert_deleted',
  ALERT_ACKNOWLEDGED: 'alert_acknowledged',

  // Settings
  WORKSPACE_SETTINGS_UPDATED: 'workspace_settings_updated',
  API_KEY_CREATED: 'api_key_created',
  API_KEY_REVOKED: 'api_key_revoked',
  BILLING_PLAN_CHECKOUT_STARTED: 'billing_plan_checkout_started',
  BILLING_PORTAL_OPENED: 'billing_portal_opened',
  BILLING_PLAN_DOWNGRADED: 'billing_plan_downgraded',
  TEAM_MEMBER_INVITED: 'team_member_invited',
  TEAM_INVITATION_CANCELLED: 'team_invitation_cancelled',
  TEAM_MEMBER_REMOVED: 'team_member_removed',
  TEAM_MEMBER_ROLE_UPDATED: 'team_member_role_updated',
  OWNERSHIP_TRANSFERRED: 'ownership_transferred',
  PRIVACY_SETTINGS_UPDATED: 'privacy_settings_updated',
  DATA_EXPORT_REQUESTED: 'data_export_requested',

  // Errors
  API_ERROR: 'api_error',
  JS_EXCEPTION: 'js_exception',
} as const;
