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
import UsageExplorer from './pages/UsageExplorer';
import RecommendationsList from './pages/RecommendationsList';
import RecommendationDetail from './pages/RecommendationDetail';
import RequestLogs from './pages/RequestLogs';
import Alerts from './pages/Alerts';
import IntegrationGuide from './pages/IntegrationGuide';
import Settings from './pages/Settings';
import CostAllocation from './pages/CostAllocation';
import Forecasting from './pages/Forecasting';
import Comparison from './pages/Comparison';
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
    name: 'Usage Explorer',
    path: '/usage',
    element: <UsageExplorer />,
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
  {
    name: 'Cost Allocation',
    path: '/cost-allocation',
    element: <CostAllocation />,
  },
  {
    name: 'Forecasting',
    path: '/forecasting',
    element: <Forecasting />,
  },
  {
    name: 'Comparison',
    path: '/comparison',
    element: <Comparison />,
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
  {
    name: 'Settings - Webhooks',
    path: '/settings/webhooks',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Integrations',
    path: '/settings/integrations',
    element: <Settings />,
    visible: false,
  },
  {
    name: 'Settings - Caching',
    path: '/settings/caching',
    element: <Settings />,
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
