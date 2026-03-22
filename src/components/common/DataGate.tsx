import { type ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Inbox, BarChart3 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface DataGateProps {
  totalRequests: number;
  minimumRequests?: number;
  loading: boolean;
  error?: Error | string | null;
  onRetry?: () => void;
  loadingSkeleton?: ReactNode;
  zeroState?: ReactNode;
  insufficientState?: ReactNode;
  children: ReactNode;
}

export default function DataGate({
  totalRequests,
  minimumRequests,
  loading,
  error,
  onRetry,
  loadingSkeleton,
  zeroState,
  insufficientState,
  children,
}: DataGateProps) {
  // 1. Loading
  if (loading) {
    return loadingSkeleton ? <>{loadingSkeleton}</> : (
      <div className="py-12 flex items-center justify-center text-muted-foreground">
        Loading...
      </div>
    );
  }

  // 2. Error
  if (error) {
    const message = typeof error === 'string' ? error : error.message;
    return (
      <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
        <CardContent className="pt-6 pb-6">
          <div className="text-center space-y-4 max-w-md mx-auto">
            <AlertTriangle className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
            <p className="text-sm text-foreground">{message}</p>
            {onRetry && (
              <Button variant="outline" onClick={onRetry}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Retry
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // 3. Zero state (no requests at all)
  if (totalRequests === 0) {
    return zeroState ? <>{zeroState}</> : (
      <Card className="border-border">
        <CardContent className="pt-6 pb-6">
          <div className="text-center space-y-3 max-w-md mx-auto">
            <Inbox className="w-12 h-12 text-muted-foreground/40 mx-auto" />
            <h3 className="text-lg font-semibold text-foreground">No data yet</h3>
            <p className="text-sm text-muted-foreground">
              Start sending requests through the proxy to see data here.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 4. Insufficient state (below minimum threshold)
  if (minimumRequests && totalRequests < minimumRequests) {
    return insufficientState ? <>{insufficientState}</> : (
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
        <CardContent className="pt-6 pb-6">
          <div className="text-center space-y-4 max-w-md mx-auto">
            <BarChart3 className="w-10 h-10 text-blue-600 dark:text-blue-400 mx-auto" />
            <h3 className="text-lg font-semibold text-foreground">Collecting more data</h3>
            <p className="text-sm text-muted-foreground">
              We need at least {minimumRequests.toLocaleString()} requests to show results.
            </p>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">{totalRequests.toLocaleString()} / {minimumRequests.toLocaleString()}</span>
              </div>
              <Progress value={Math.min((totalRequests / minimumRequests) * 100, 100)} className="h-3" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 5. Sufficient data — render children
  return <>{children}</>;
}
