import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from 'sonner';
import { Events } from '@/lib/analytics/events';

import routes from './routes';

import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { RouteGuard } from '@/components/common/RouteGuard';
import { Toaster as RadixToaster } from '@/components/ui/toaster';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner } from '@/components/OfflineBanner';

function PageViewTracker() {
  const location = useLocation();
  const ph = usePostHog();
  useEffect(() => {
    ph?.capture(Events.PAGE_VIEWED, {
      path: location.pathname,
      search: location.search,
    });
  }, [location, ph]);
  return null;
}

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
      <Router>
        <PageViewTracker />
        <AuthProvider>
          <RouteGuard>
            <IntersectObserver />
            <OfflineBanner />
            <div className="flex flex-col min-h-screen">
              <main className="flex-grow">
                <Routes>
                  {routes.map((route, index) => (
                    <Route
                      key={index}
                      path={route.path}
                      element={route.element}
                    />
                  ))}
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </main>
            </div>
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  fontSize: '14px',
                  padding: '12px 16px',
                  minHeight: '48px',
                },
                classNames: {
                  toast: 'sonner-toast',
                  success: 'sonner-success',
                  error: 'sonner-error',
                },
              }}
            />
            <RadixToaster />
          </RouteGuard>
        </AuthProvider>
      </Router>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
