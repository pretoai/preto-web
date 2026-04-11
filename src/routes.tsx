import { Navigate } from 'react-router-dom';
import JoinWorkspace from './pages/JoinWorkspace';
import SignUp from './pages/SignUp';
import LogIn from './pages/LogIn';
import ForgotPassword from './pages/ForgotPassword';
import OAuthCallback from './pages/OAuthCallback';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import OnboardingConnect from './pages/OnboardingConnect';
import OnboardingVerify from './pages/OnboardingVerify';
import OnboardingTags from './pages/OnboardingTags';
import Dashboard from './pages/Dashboard';
import RecommendationsList from './pages/RecommendationsList';
import RecommendationDetail from './pages/RecommendationDetail';
import RequestLogs from './pages/RequestLogs';
import Alerts from './pages/Alerts';
import IntegrationGuide from './pages/IntegrationGuide';
import Settings from './pages/Settings';
import CostInsights from './pages/CostInsights';
import PIIAuditLog from './pages/PIIAuditLog';
import DeveloperDashboard from './pages/DeveloperDashboard';
import RequestTrace from './pages/RequestTrace';
import Notifications from './pages/Notifications';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'Sign Up',
    path: '/signup',
    element: <SignUp />,
    visible: false,
  },
  {
    name: 'Log In',
    path: '/login',
    element: <LogIn />,
    visible: false,
  },
  {
    name: 'Forgot Password',
    path: '/forgot-password',
    element: <ForgotPassword />,
    visible: false,
  },
  {
    name: 'OAuth Callback',
    path: '/oauth/callback',
    element: <OAuthCallback />,
    visible: false,
  },
  {
    name: 'Onboarding - Connect',
    path: '/onboarding/connect',
    element: <OnboardingConnect />,
    visible: false,
  },
  {
    name: 'Onboarding - Verify',
    path: '/onboarding/verify',
    element: <OnboardingVerify />,
    visible: false,
  },
  {
    name: 'Onboarding - Tags',
    path: '/onboarding/tags',
    element: <OnboardingTags />,
    visible: false,
  },
  {
    name: 'Dashboard',
    path: '/dashboard',
    element: <Dashboard />,
  },
  {
    name: 'Usage Explorer Redirect',
    path: '/usage',
    element: <Navigate to="/logs" replace />,
    visible: false,
  },
  {
    name: 'Recommendations',
    path: '/recommendations',
    element: <RecommendationsList />,
  },
  {
    name: 'Recommendation Detail',
    path: '/recommendations/:id',
    element: <RecommendationDetail />,
    visible: false,
  },
  {
    name: 'Request Logs',
    path: '/logs',
    element: <RequestLogs />,
  },
  {
    name: 'Alerts',
    path: '/alerts',
    element: <Alerts />,
  },
  // Cost Insights (consolidated page)
  {
    name: 'Cost Insights',
    path: '/cost-insights',
    element: <CostInsights />,
  },
  {
    name: 'Cost Insights - Tab',
    path: '/cost-insights/:tab',
    element: <CostInsights />,
    visible: false,
  },
  // Redirects from old routes
  {
    name: 'Forecasting Redirect',
    path: '/forecasting',
    element: <Navigate to="/cost-insights/forecasting" replace />,
    visible: false,
  },
  {
    name: 'Comparison Redirect',
    path: '/comparison',
    element: <Navigate to="/cost-insights/comparison" replace />,
    visible: false,
  },
  {
    name: 'Cost Allocation Redirect',
    path: '/cost-allocation',
    element: <Navigate to="/cost-insights/allocation" replace />,
    visible: false,
  },
  {
    name: 'PII Audit Log',
    path: '/pii-audit',
    element: <PIIAuditLog />,
    visible: false,
  },
  {
    name: 'Request Trace',
    path: '/logs/:requestId/trace',
    element: <RequestTrace />,
    visible: false,
  },
  {
    name: 'Integration Guide',
    path: '/integration-guide',
    element: <IntegrationGuide />,
    visible: false,
  },
  {
    name: 'Settings',
    path: '/settings',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - General',
    path: '/settings/general',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - API Keys',
    path: '/settings/api-keys',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Team',
    path: '/settings/team',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Billing',
    path: '/settings/billing',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Privacy',
    path: '/settings/privacy',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Budget',
    path: '/settings/budget',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Cache',
    path: '/settings/cache',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Routing',
    path: '/settings/routing',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Guardrails',
    path: '/settings/guardrails',
    element: <Settings />,
    visible: false,
  },
  // Hidden settings tabs redirect to general
  {
    name: 'Settings - Webhooks',
    path: '/settings/webhooks',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Integrations Redirect',
    path: '/settings/integrations',
    element: <Navigate to="/settings/general" replace />,
    visible: false,
  },
  {
    name: 'Settings - Caching Redirect',
    path: '/settings/caching',
    element: <Navigate to="/settings/general" replace />,
    visible: false,
  },
  // Developer Intelligence
  {
    name: 'Notifications',
    path: '/notifications',
    element: <Notifications />,
    visible: false,
  },
  {
    name: 'Developer Dashboard',
    path: '/developer',
    element: <DeveloperDashboard />,
  },
  {
    name: 'Developer Dashboard - Tab',
    path: '/developer/:tab',
    element: <DeveloperDashboard />,
    visible: false,
  },
  {
    name: 'Join Workspace',
    path: '/join/:token',
    element: <JoinWorkspace />,
    visible: false,
  },
  {
    name: 'Privacy Policy',
    path: '/policy',
    element: <PrivacyPolicy />,
    visible: false,
  },
  {
    name: 'Terms of Service',
    path: '/service',
    element: <TermsOfService />,
    visible: false,
  },
];

export default routes;
