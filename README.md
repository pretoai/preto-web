# Welcome to Your Miaoda Project
Miaoda Application Link URL
    URL:https://medo.dev/projects/app-9fjmrj3iqsch

# Preto.ai - AI Cost Optimization Platform

**Tagline:** "Cut your AI costs. Not your features."

## Overview

Preto.ai is a zero-code AI cost optimization platform that helps developers and CTOs track, analyze, and reduce their AI API spending through intelligent proxy-based monitoring and actionable recommendations.

## Features

### 🔐 Authentication & Onboarding
- **Sign Up/Login**: Email-based authentication with OAuth support (Google, GitHub)
- **3-Step Onboarding Wizard**:
  1. Connect Provider - Integration instructions with proxy URL
  2. First Request Detection - Real-time listening for API calls
  3. Request Tagging - Optional custom headers for feature/user/environment tracking

### 📊 Dashboard
- **KPI Cards**: Total spend, requests, average cost per request, available savings
- **Spend Over Time Chart**: Daily breakdown by model
- **Cost by Model**: Donut chart with percentage distribution
- **Cost by Feature**: Bar chart showing spend by feature tag
- **Top Recommendations**: High-impact optimization opportunities
- **Recent Activity Feed**: Live tail of last 10 requests

### 🔍 Usage Explorer
- **Multi-dimensional Analysis**:
  - By Model: Request count, tokens, cost breakdown
  - By Feature: Cost allocation per feature tag
  - By User: Per-user cost analysis
  - By Day: Calendar-style daily spend view
  - By Hour: Hourly distribution for peak usage identification
- **Advanced Filtering**: Model, feature, user ID, environment, status, cost range
- **Export to CSV**: Download detailed breakdowns

### 💡 Recommendations
- **Recommendation Types**:
  - Model Downgrade Opportunity
  - Duplicate Request Caching
  - Rate Limit Waste
  - Cheaper Embeddings
  - Prompt Optimization
- **Detailed Analysis**: Evidence, implementation guide, risk assessment
- **Actions**: Mark as implemented, dismiss, remind later

### 📝 Request Logs
- **Detailed History**: Full request/response logging (toggleable)
- **Search & Filter**: Full-text search, multi-dimensional filters
- **Request Detail Modal**: Complete request information with optimization hints
- **Export**: CSV export for analysis

### 🔔 Alerts
- **Alert Types**:
  - Budget Threshold
  - Spend Spike
  - Daily Limit
  - Error Rate
  - New Savings Found
- **Notification Channels**: Email, Slack, Webhook
- **Alert History**: Chronological log of past alerts

### ⚙️ Settings
- **General**: Workspace name, timezone, currency, weekly reports
- **API Keys**: Manage Preto.ai API keys and proxy endpoints
- **Team Management**: Invite members, assign roles (Viewer, Admin, Owner)
- **Billing**: Plan comparison (Free, Pro, Business), payment method, invoices
- **Privacy**: Prompt logging toggle, data retention, export, workspace deletion

## Integration Method

Preto.ai uses a proxy-based architecture that requires minimal code changes:

### Before:
```python
from openai import OpenAI

client = OpenAI(
    api_key="YOUR_OPENAI_KEY"
)
```

### After:
```python
from openai import OpenAI

client = OpenAI(
    base_url="https://proxy.preto.ai/v1/openai",
    api_key="YOUR_OPENAI_KEY",
    default_headers={
        "X-Preto-Key": "YOUR_PRETO_KEY"
    }
)
```

### Optional Custom Headers:
- `X-Preto-Feature`: Feature identification
- `X-Preto-User-Id`: End-user tracking
- `X-Preto-Environment`: Environment classification (prod/staging/dev)

## User Roles

| Role | View Data | Manage Alerts | Manage Team | Billing Access |
|------|-----------|---------------|-------------|----------------|
| Viewer | ✅ | ❌ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ❌ |
| Owner | ✅ | ✅ | ✅ | ✅ |

## Pricing Tiers

### Free Plan - $0/month
- 10,000 requests/month
- 1 user
- 7-day data retention
- Email alerts

### Pro Plan - $49/month
- 250,000 requests/month
- 5 users
- 90-day data retention
- Email and Slack alerts

### Business Plan - $199/month
- 2,000,000 requests/month
- Unlimited users
- 1-year data retention
- Email, Slack, and Webhook alerts
- SSO support
- CSV export

## Technology Stack

- **Frontend**: React 18 + TypeScript + Vite
- **UI Framework**: shadcn/ui + Tailwind CSS
- **Animations**: Framer Motion
- **Notifications**: Sonner (toast notifications)
- **Form Validation**: React Hook Form + Zod
- **Authentication**: Custom JWT-based authentication with OAuth support
- **Data Layer**: Real API integration with mock data fallback
- **Charts**: Recharts
- **State Management**: React Context + Hooks
- **Routing**: React Router v7
- **HTTP Client**: Axios with interceptors

## Phase 4 Features (Production Ready)

### 🔔 Notifications System
- Real-time notification bell with unread count
- Polling every 60 seconds for updates
- Dropdown with recent 5 notifications
- Sidebar badges for Alerts and Recommendations
- Mark as read functionality

### ✨ Animations & Transitions
- Dashboard card fade-in animations (Framer Motion)
- Onboarding progress bar transitions (500ms ease-out)
- Request received pulse animation
- Filter banner slide-down effects
- Table row hover transitions (100ms)
- Loading spinner with 200ms delay (prevents flash)
- Smooth slide-over panels
- Toast notification animations

### 📱 Responsive Design
- Mobile-first approach with breakpoints
- Hamburger menu for mobile sidebar
- Card view on mobile for logs table
- Scrollable settings tabs on mobile
- Responsive dashboard grid (4 → 2 → 1 columns)
- All touch targets ≥44px on mobile

### 🛡️ Error Handling & Network
- Global ErrorBoundary component
- Offline detection banner
- Network status monitoring
- Request deduplication
- Retry logic with exponential backoff

### ⚡ Performance Optimizations
- React.memo for heavy components
- Code splitting and lazy loading
- Optimized bundle size
- Efficient re-render prevention

### 📝 Form Validation & Rate Limiting
- Zod schemas for all forms
- React Hook Form integration
- Rate limit countdown timers on buttons
- Inline validation error messages

## Design System

**Stripe-Inspired Design**: Professional SaaS aesthetic with indigo-violet primary color, clean typography, and subtle shadows.

### Color Palette:
- **Primary**: Soft coral (#FF9B9B)
- **Secondary**: Lavender (#C5A3FF)
- **Accent**: Mint green (#A8E6CF)
- **Success**: Sage green (#90C695)
- **Warning**: Peach (#FFD4A3)
- **Destructive**: Rose (#FF8B94)

## Mock Data Structure

### Mock Data Entities:
- **workspaces**: Workspace configuration
- **profiles**: User profiles with role-based access
- **api_keys**: Preto.ai API key management
- **requests**: API request logs with full metadata
- **recommendations**: Cost optimization suggestions
- **alerts**: Alert rules and configurations
- **alert_history**: Historical alert triggers
- **team_invitations**: Pending team member invitations

### Security:
- JWT-based authentication with localStorage
- Role-based access control
- Workspace isolation
- Ready for backend integration with minimal changes

## Development

### Prerequisites:
- Node.js 18+
- npm or pnpm

### Setup:
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run linter
npm run lint
```

### Environment Variables:
```env
# API Configuration
VITE_API_URL=http://localhost:8000/api/v1
VITE_USE_MOCK_DATA=false  # Toggle to true for mock mode
VITE_API_TIMEOUT=30000    # 30 seconds
VITE_ENABLE_REQUEST_LOGGING=true  # Dev logging

# Auth
VITE_APP_ID=app-9fjmrj3iqsch

# Feature Flags
VITE_ENABLE_ANALYTICS=false
VITE_LOG_LEVEL=debug
# VITE_API_URL=your-backend-api-url
# VITE_USE_MOCK_DATA=false
```

## Mock Authentication & Data

The application uses a mock JWT-based authentication system with centralized mock data for development and testing purposes.

### Test Credentials:
```
Email: demo@preto.ai
Password: demo123
```

Or create your own account - all data is stored locally in localStorage.

The application includes:
- Mock user authentication with JWT tokens
- 500 sample requests
- 3 recommendations
- 2 alerts
- Simulated API latency for realistic UX

All data is ready for seamless backend integration through the `@/services/api` layer.

## Key User Flows

### Flow A: Indie Hacker (Sam) - First 10 Minutes
1. Sign up with OAuth
2. Complete onboarding wizard
3. Update code with proxy URL
4. Wait for first request detection
5. View initial cost data on Dashboard
6. After 100+ requests, review Recommendations
7. Implement model downgrade suggestion
8. Monitor savings on Dashboard

### Flow B: CTO (Alex) - First Day
1. Sign up and complete onboarding
2. Add feature tags to API requests
3. View cost breakdown by feature on Dashboard
4. Explore detailed analytics in Usage Explorer
5. Export CSV for board presentation
6. Configure budget alert
7. Invite engineering team as Viewers
8. Share top recommendations with team
9. Implement optimization suggestions
10. Present savings metrics at board meeting

### Flow C: Returning User - Daily Check
1. Log in
2. Glance at Dashboard KPI cards and trend
3. Check for new recommendations
4. Review alert status
5. Complete in under 2 minutes

## Privacy & Security

- **Prompt Logging**: Toggleable in Privacy Settings
- **Data Control**: User-initiated data export and deletion
- **Privacy Guarantee**: Prompts never shared or used for training
- **Encryption**: All data encrypted at rest and in transit

## Support

For questions or issues, please contact support@preto.ai

## License

Copyright © 2026 Preto.ai. All rights reserved.
