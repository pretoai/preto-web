# Preto.ai Requirements Document

## 1. Application Overview

**Application Name:** Preto.ai

**Application Description:** A zero-code AI cost optimization platform that helps developers and CTOs track, analyze, and reduce AI API spending through agent-based monitoring and actionable recommendations.

**Tagline:** Cut your AI costs. Not your features.

**Target Users:**
- Solo developers (like Sam): Seeking cost visibility and quick optimizations
- CTOs (like Alex): Need detailed analysis and team collaboration
- FinOps teams (like Jordan): Need cost allocation and reporting

**Integration Method:** Agent-based integration via baseURL change

**Supported Providers:**
- Phase 1: OpenAI
- Phase 1B: Anthropic

**Deployment:** Cloud-based SaaS

---

## 2. Core Features

### 2.1 Authentication & Onboarding

**Sign Up (Screen 0.1)**
- Split-screen layout with value proposition and social proof
- Sign-up fields: Name, Email, Password, Company Name (optional)
- OAuth options: Google and GitHub
- Free tier: 10,000 requests/month, no credit card required
- Footer link to login page
- **Hardcoded data:** All form fields are fully functional and allow user input
- **Test credentials for signup:**
  - Email: demo@preto.ai
  - Password: PretoDemo2026!
  - Name: Demo User
  - Company: Demo Company

**Log In (Screen 0.2)**
- Same split-screen layout as sign-up
- Email and password authentication
- OAuth options: Google and GitHub
- Forgot password functionality
- Footer link to sign-up page
- **Hardcoded data:** All form fields are fully functional and allow user input
- **Test credentials for login:**
  - Email: demo@preto.ai
  - Password: PretoDemo2026!
  - Alternative account:
    - Email: alex@preto.ai
    - Password: AlexDemo2026!

**Onboarding Wizard (Screen 0.3)**

*Step 1: Connect Provider*
- Display integration instructions with <50ms latency promise
- Show proxy URL replacement: `https://api.openai.com/v1` → `https://proxy.preto.ai/v1/openai`
- Provide Preto API key with copy functionality
- Python, Node.js, and cURL code examples
- Options: Skip or I've updated my code
- **Hardcoded data:** Display sample API key `pk_live_a3f8c91b2d4e7f0123456789abcdef01`

*Step 2: First Request Detection*
- Real-time listening for first API call
- Display test request command
- Show success confirmation with model, tokens, and cost
- Manual refresh option
- **Hardcoded data:** After 5 seconds of waiting, automatically transition to success state showing: Model: gpt-4, Tokens: 1,245, Cost: $0.037, Latency: 2,340ms

*Step 3: Request Tagging (Optional)*
- Explain custom headers for feature/user/environment tagging:
  - `X-Preto-Feature`: Feature identification
  - `X-Preto-User-Id`: End-user tracking
  - `X-Preto-Environment`: Environment classification
- Options: Skip or Go to Dashboard

**Team Invite (Screen 0.4)**
- Email-based invites with role selection
- Bulk invite via comma-separated emails
- Generate magic invite link
- Role definitions:
  - Viewer: View data only
  - Admin: Full access except billing
  - Owner: Full access including billing
- **Hardcoded data:** All form fields are fully functional and allow user input

### 2.2 Dashboard (Screen 1.0)

**KPI Cards**
- Total spend with month-over-month percentage change
- Total requests with month-over-month percentage change
- Average cost per request with month-over-month percentage change
- Potential savings
- **Hardcoded data:**
  - Total Spend: $4,287.50 (+12.3% from last month)
  - Total Requests: 125,430 (+8.7% from last month)
  - Avg Cost/Request: $0.034 (+3.3% from last month)
  - Potential Savings: $1,245.00

**Spend Trend Chart**
- Stacked area chart showing daily spend breakdown by model
- Date range selector: Today / 7 days / 30 days / Custom
- Color-coded model legend
- **Hardcoded data:** Display 30 days of sample data with GPT-4 ($80-150/day), GPT-3.5-turbo ($20-40/day), text-embedding-ada-002 ($5-15/day)

**Cost by Model**
- Donut chart showing percentage and amount per model
- Click-to-filter functionality
- **Hardcoded data:**
  - GPT-4: $2,850 (66.5%)
  - GPT-3.5-turbo: $980 (22.9%)
  - text-embedding-ada-002: $457.50 (10.6%)

**Cost by Feature**
- Horizontal bar chart showing spend by feature tag
- Only visible when `X-Preto-Feature` header is used
- **Hardcoded data:**
  - chat: $1,820 (42.4%)
  - summarize: $1,285 (30.0%)
  - code-gen: $782.50 (18.3%)
  - search: $400 (9.3%)

**Top Recommendations**
- Summary cards of high-impact optimization opportunities
- Severity indicators (High/Medium/Low)
- Estimated savings per recommendation
- Link to full recommendations page
- **Hardcoded data:** Display 3 sample recommendations:
  1. Model Downgrade Opportunity - High - Save $845/month
  2. Implement Caching - Medium - Save $420/month
  3. Optimize Prompts - Low - Save $180/month

**Recent Activity Feed**
- Real-time tail of last 10 requests
- Display: Timestamp, Model, Tokens, Cost, Feature tag
- Link to detailed request logs
- **Hardcoded data:** Display 10 sample recent requests with varying models, timestamps (last 2 hours), token counts (500-3000), costs ($0.015-$0.095)

### 2.3 Usage Explorer (Screen 2.0)

**Filter Bar**
- Multi-dimensional filters: Model, Feature, User ID, Environment, Status, Cost range
- Apply and reset functionality
- **Hardcoded data:** All filters are fully functional

**Analysis Tabs**
- By Model: Request count, tokens, cost, percentage breakdown
- By Feature: Cost allocation per feature tag (requires `X-Preto-Feature`)
- By User: Cost analysis per user (requires `X-Preto-User-Id`)
- By Day: Calendar-style daily spend view
- By Hour: Hourly distribution for peak usage identification
- **Hardcoded data:**
  - By Model: GPT-4 (45,230 requests, 12.5M tokens, $2,850), GPT-3.5-turbo (68,900 requests, 8.2M tokens, $980), text-embedding-ada-002 (11,300 requests, 2.1M tokens, $457.50)
  - By Feature: chat (52,100 requests, $1,820), summarize (38,450 requests, $1,285), code-gen (24,680 requests, $782.50), search (10,200 requests, $400)
  - By User: user_123 ($1,245), user_456 ($987), user_789 ($654), user_012 ($432)
  - By Day: Last 30 days with daily totals ranging $95-$185
  - By Hour: Peak hours 9am-11am ($45-65/hour), 2pm-4pm ($40-55/hour)

**Trend Chart**
- Stacked bar chart showing daily breakdown by selected dimension
- **Hardcoded data:** Display corresponding data based on selected tab

**Breakdown Table**
- Detailed metrics table with export to CSV functionality
- Columns: Dimension name, Request count, Tokens, Cost, Percentage of total
- Click-through to filtered request logs
- **Hardcoded data:** Display data matching selected analysis tab

**Empty States**
- Feature breakdown: Prompt to add `X-Preto-Feature` header with integration guide
- User breakdown: Prompt to add `X-Preto-User-Id` header

### 2.4 Recommendations (Screens 3.1 & 3.2)

**Recommendations List (Screen 3.1)**

*Summary Card*
- Total potential savings amount and percentage
- Number of opportunities available
- **Hardcoded data:** Total Potential Savings: $1,445/month (33.7% reduction)

*Filtering & Sorting*
- Filter by impact level: All / High / Medium / Low
- Sort by: Savings / Ease / Impact

*Recommendation Types*

1. **Model Downgrade Opportunities**
   - Identify requests using expensive models for simple tasks
   - Suggest cheaper model alternatives
   - Show affected request count and savings estimate
   - **Hardcoded data:** 3,240 requests could use GPT-3.5-turbo instead of GPT-4, saving $845/month

2. **Duplicate Request Caching**
   - Detect repeated prompts
   - Calculate cost of redundant API calls
   - Suggest implementing caching
   - **Hardcoded data:** 1,850 duplicate requests detected, saving $420/month with caching

3. **Rate Limit Waste**
   - Track retry costs from rate limiting
   - Recommend intelligent queuing solutions
   - **Hardcoded data:** 420 rate-limited retries costing $125/month

4. **Cheaper Embeddings**
   - Identify opportunities to use lower-cost embedding models
   - **Hardcoded data:** 2,100 embedding requests could use text-embedding-3-small, saving $95/month

5. **Prompt Optimization**
   - Flag bloated prompts for token reduction
   - **Hardcoded data:** 15 prompts averaging 2,400 tokens could be reduced by 30%, saving $180/month

**Recommendation Details (Screen 3.2)**

*Overview Card*
- Monthly savings amount and percentage
- Affected request count
- Risk level assessment
- Implementation effort estimate
- **Hardcoded data:** Display details for selected recommendation

*What We Found Section*
- Detailed explanation of optimization opportunity

*Evidence Section*
- Data table supporting the recommendation
- Token range distribution
- Current vs optimized cost comparison
- Links to affected requests in logs
- **Hardcoded data:** Display sample evidence data with charts and tables

*Implementation Guide*
- Code examples for manual implementation
- Mention of future auto-routing option

*Risk Assessment*
- Quality impact evaluation
- Rollback difficulty
- Testing recommendations

*Actions*
- Mark as Implemented: Track savings over time
- Ignore: Hide with reason selection
- Remind Later: Snooze for 7/14/30 days
- **Hardcoded data:** All action buttons are fully functional

**Empty State**
- Display when insufficient data (less than 100 requests)
- Show progress bar toward minimum threshold

### 2.5 Request Logs (Screens 4.0 & 4.1)

**Log Table (Screen 4.0)**

*Search & Filtering*
- Full-text search by prompt content or request ID
- Multi-dimensional filters: Model, Feature, User ID, Status, Date range, Cost range
- **Hardcoded data:** All filters are fully functional

*Table Columns*
- Timestamp
- Model name
- Input tokens
- Output tokens
- Cost
- Feature tag
- **Hardcoded data:** Display 50 sample log entries with varying data across all columns, timestamps from last 7 days

*Features*
- Pagination controls
- Export to CSV
- Click-through to request details

**Request Details Modal (Screen 4.1)**

*Overview Section*
- Request ID and timestamp
- Status code
- Model version
- Latency
- Token breakdown and cost
- Total cost
- **Hardcoded data:** Display sample request details:
  - Request ID: req_a3f8c91b2d4e7f01
  - Timestamp: 2026-02-13 05:32:18
  - Status: 200 OK
  - Model: gpt-4-0613
  - Latency: 2,340ms
  - Input tokens: 845, Output tokens: 400
  - Cost: $0.037

*Tags Section*
- Feature, User ID, Environment values
- **Hardcoded data:** Feature: chat, User ID: user_123, Environment: production

*Prompt & Completion*
- Full prompt text with expand option
- Full completion text with expand option
- Privacy note: Toggle available in settings
- **Hardcoded data:** Display sample prompt and completion text

*Optimization Hints*
- Contextual suggestions based on request characteristics
- Estimated savings per request
- **Hardcoded data:** Display 2-3 relevant optimization suggestions

*Raw Headers*
- Expandable section for full request/response inspection
- **Hardcoded data:** Display sample request/response headers

### 2.6 Alerts (Screens 5.1, 5.2, 5.3)

**Alert List (Screen 5.1)**

*Tabs*
- Active Alerts: Currently triggered alerts
- Alert History: Past alert log
- Alert Rules: Configured alert conditions

*Active Alert Cards*
- Severity indicator (Critical/Warning/Info)
- Alert type and trigger time
- Current metric vs threshold
- Projected value
- Actions: View details, Acknowledge
- **Hardcoded data:** Display 2 active alerts:
  1. Budget Threshold - Warning - 85% of monthly budget reached ($3,655 of $4,300)
  2. Spend Spike - Critical - 240% increase in last hour ($125 vs $35 average)

**Create/Edit Alert Rule (Screen 5.2)**

*Alert Configuration*
- Alert name
- Alert type selection:
  - Budget Threshold
  - Spend Spike
  - Daily Limit
  - Error Rate
  - New Savings Found
- **Hardcoded data:** All form fields are fully functional and allow user input

*Parameters (varies by type)*
- Budget Threshold example:
  - Monthly budget amount
  - Alert percentage thresholds (50%/80%/100%)
  - Severity level
- **Hardcoded data:** All parameter fields are fully functional

*Notification Channels*
- Email with recipient addresses
- Slack with channel specification
- Webhook with URL
- **Hardcoded data:** All channel configuration fields are fully functional

*Frequency Settings*
- Once per trigger
- Hourly while active
- Daily maximum

**Alert History (Screen 5.3)**
- Chronological table of past alerts
- Columns: Timestamp, Type, Severity, Status
- Filtering and search functionality
- **Hardcoded data:** Display 20 historical alert entries from last 30 days

### 2.7 Settings (Screens 6.1-6.5)

**General Settings (Screen 6.1)**
- Workspace name
- Timezone selection
- Default currency
- Weekly email report toggle with recipients
- **Hardcoded data:** All settings fields are fully functional and allow user input

**API Keys (Screen 6.2)**

*Key Management*
- List of API keys with name, key preview, creation date, status
- Create new key functionality
- Key revocation
- **Hardcoded data:** Display 2 existing keys:
  1. Production Key - pk_live_a3f8...def01 - Created Jan 15, 2026 - Active
  2. Development Key - pk_test_b4g9...ghi23 - Created Jan 20, 2026 - Active
- **All key management actions are fully functional**

*Proxy Endpoints*
- OpenAI: `https://proxy.preto.ai/v1/openai`
- Anthropic: `https://proxy.preto.ai/v1/anthropic` (Coming soon)

*Integration Guide*
- Python, Node.js, cURL, Go code snippets
- Same examples as onboarding

**Team Management (Screen 6.3)**

*Team Members Table*
- Name, Email, Role, Actions
- Edit role functionality
- Pending invite status with resend option
- **Hardcoded data:** Display 4 team members:
  1. Alex Thompson - alex@company.com - Owner - Active
  2. Sarah Chen - sarah@company.com - Admin - Active
  3. Mike Johnson - mike@company.com - Viewer - Active
  4. jane@newco.com - Admin - Pending (invited 2 days ago)
- **All team management actions are fully functional**

*Invite Members*
- Email invite with role selection
- **Hardcoded data:** All form fields are fully functional and allow user input

*Invite Link*
- Shareable magic link with default role
- Link regeneration option
- **Hardcoded data:** Display sample invite link with copy functionality

**Billing (Screen 6.4)**

*Current Plan Card*
- Plan name and limits
- Usage progress bars
- Upgrade CTA
- **Hardcoded data:**
  - Current Plan: Professional
  - Usage: 125,430 / 250,000 requests (50.2%)
  - Users: 4 / 5
  - Data Retention: 90 days

*Plan Comparison*
- Free: $0/month, 10K requests, 1 user, 7-day retention, Email alerts
- Professional: $49/month, 250K requests, 5 users, 90-day retention, Slack alerts
- Business: $199/month, 2M requests, Unlimited users, 1-year retention, Webhooks, SSO, CSV export

*Invoices*
- Historical invoice list with download links
- **Hardcoded data:** Display 6 past invoices from last 6 months

*Payment Method*
- Current payment method display
- Update functionality
- **Hardcoded data:** Display sample payment method (Visa ending in 4242), all update actions are fully functional

**Privacy Settings (Screen 6.5)**

*Prompt Logging*
- Toggle for full prompt/completion storage
- Explanation of on vs off states
- Privacy guarantee statement
- **Hardcoded data:** Toggle is fully functional

*Data Retention*
- Current plan retention period
- Data deletion request option

*Data Export*
- Export all data as JSON
- **Hardcoded data:** Export button is fully functional

*Workspace Deletion*
- Irreversible workspace and data deletion
- **Hardcoded data:** Delete action is fully functional with confirmation dialog

### 2.8 Sidebar Navigation

**Navigation Menu**
- Dashboard
- Usage Explorer
- Recommendations
- Request Logs
- Alerts
- Settings

**Request Usage Widget**
- Display current request usage for the billing period
- Show requests used vs available requests
- Visual progress bar or circular progress indicator
- Percentage display
- Plan tier indicator
- **Hardcoded data:**
  - Requests Used: 125,430 / 250,000
  - Percentage: 50.2%
  - Plan: Professional
  - Visual progress bar showing 50.2% filled
- Widget positioned at bottom of sidebar navigation
- Compact design to fit within sidebar width
- Click-through to Billing settings page

---

## 3. Complete User Journey Map

### 3.1 Complete Path (Happy Path)

**Entry Points:**

A. Direct visit: preto.ai → Landing marketing site → Click Get Started → /signup

B. Invite link: Receive email invite → Click link → /signup?invite=abc123

C. Organic: Discover on GitHub → Click Try Cloud → /signup

**Journey:**

/signup
  ↓  (Account creation)
/onboarding/connect       ← Step 1: See proxy URL + API key
  ↓  (Click I've updated my code)
/onboarding/verify        ← Step 2: Wait for first request
  ↓  (Request detected - auto after 5 seconds with hardcoded data)
/onboarding/tags          ← Step 3: Learn about optional headers
  ↓  (Click Go to Dashboard)
/dashboard                ← First dashboard view (sidebar appears with request usage widget)
  ↓  (Data starts flowing - all hardcoded)
Activated user ✅

### 3.2 Alternative Paths

**Path: Skip all steps**
/signup → /onboarding/connect → [Skip] → /dashboard (with Finish Setup banner)

**Path: Skip verification**
/signup → /onboarding/connect → /onboarding/verify → [Skip] → /onboarding/tags → /dashboard

**Path: OAuth sign-up**
/signup → [Continue with Google] → Google authorization → /onboarding/connect (skip form)

**Path: Invited join**
/signup?invite=abc123 → Form (workspace pre-selected) → /onboarding/connect → ...

**Path: Return after skip**
/dashboard → Click Finish Setup banner → /onboarding/connect (resume from where left off)

**Path: Already logged in visits /signup**
/signup → Detect session → Redirect to /dashboard

**Path: Completed onboarding visits /onboarding/***
/onboarding/connect → Detect onboarding_complete → Redirect to /dashboard

### 3.3 Time Budget

- Sign-up form: 30s (OAuth) or 60s (email)
- Onboarding Step 1 (connect): 2-3 minutes (read + copy)
- Onboarding Step 2 (verify): 5 seconds (auto-transition with hardcoded data)
- Onboarding Step 3 (tags): 30s (read, usually skip)
- Total target: Sign-up to first dashboard data in under 5 minutes

---

## 4. Routing Structure & Guards

| Route | Access | Guard Rules |
|-------|--------|-------------|
| /signup | Public | Redirect to /dashboard if logged in |
| /login | Public | Redirect to /dashboard if logged in |
| /forgot-password | Public | Always accessible |
| /reset-password?token=xxx | Public | Server-side token validation |
| /onboarding/connect | Protected | Requires auth; redirect to /dashboard if onboarding_complete |
| /onboarding/verify | Protected | Requires auth; redirect to /dashboard if onboarding_complete |
| /onboarding/tags | Protected | Requires auth; redirect to /dashboard if onboarding_complete |
| /dashboard | Protected | Requires auth; show Finish Setup banner if !onboarding_complete |

### 4.1 Authentication State Machine

**States:**
- ANONYMOUS: Can access /signup, /login, /forgot-password, /reset-password
- AUTHENTICATED_NEW: Has account, onboarding incomplete → Force into /onboarding/*
- AUTHENTICATED_READY: Has account, onboarding complete → Full app access

**Transitions:**
- ANONYMOUS → Sign up → AUTHENTICATED_NEW
- ANONYMOUS → Log in (existing user, onboarding complete) → AUTHENTICATED_READY
- ANONYMOUS → Log in (existing user, onboarding incomplete) → AUTHENTICATED_NEW
- AUTHENTICATED_NEW → Complete onboarding → AUTHENTICATED_READY
- AUTHENTICATED_NEW → Skip onboarding → AUTHENTICATED_READY (with banner flag)
- Any state → Log out → ANONYMOUS

---

## 5. Additional Implementation Notes

**Hardcoded Data Strategy:**
- All forms throughout the application are fully functional and allow user input
- All interactive elements (buttons, toggles, dropdowns) are fully functional
- Dashboard and analytics screens display realistic sample data
- Onboarding Step 2 automatically transitions to success state after 5 seconds with hardcoded request data
- Request logs, recommendations, and alerts display pre-populated sample data
- All data export, filtering, and search functionalities work with the hardcoded dataset
- Team management, API key management, and settings modifications are fully functional
- Payment and billing actions are functional (though connected to test/sandbox payment systems)
- Sidebar request usage widget displays hardcoded usage data

**Data Persistence:**
- User inputs in forms are stored and persist across sessions
- User preferences and settings are saved
- Created alerts, API keys, and team invitations are stored
- Onboarding progress is tracked and saved

**Interactive Features:**
- All copy-to-clipboard buttons work
- All modal dialogs and slide-out panels function correctly
- All navigation and routing work as specified
- All filters, sorts, and search functions operate on the hardcoded dataset
- All form validations execute as specified
- All keyboard shortcuts function as documented
- Request usage widget in sidebar is clickable and links to billing settings

---

## 6. Technical Stack Considerations

**Frontend:**
- React with Tailwind CSS and Shadcn components
- Client-side routing
- State management for user session and preferences
- Chart library for data visualizations

**Authentication:**
- Session-based authentication
- OAuth integration for Google and GitHub
- Secure password hashing

**Data Storage:**
- User accounts and preferences
- API keys (encrypted)
- Alert configurations
- Team memberships
- Onboarding progress flags

**API Integration:**
- Proxy service for OpenAI API calls
- Request logging and cost calculation
- Real-time data streaming for dashboard updates

---

## 7. Success Metrics

**User Activation:**
- Percentage of users completing onboarding
- Time from sign-up to first dashboard view
- Percentage of users adding feature tags

**Engagement:**
- Daily/weekly active users
- Average session duration
- Feature adoption rates (recommendations, alerts, exports)

**Value Delivery:**
- Average cost savings per user
- Number of recommendations implemented
- User retention rate

**Conversion:**
- Free to paid conversion rate
- Upgrade from Professional to Business
- Team size growth

---

This requirements document provides a comprehensive specification for building the Preto.ai application with fully functional forms and hardcoded data at all steps, enabling immediate user interaction and demonstration of all features.