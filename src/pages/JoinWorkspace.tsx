import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { acceptInviteLink } from '@/services/api';
import { Button } from '@/components/ui/button';

type Status = 'loading' | 'success' | 'error';

export default function JoinWorkspace() {
  const { token } = useParams<{ token: string }>();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');

  useEffect(() => {
    if (loading) return;

    if (!user) {
      // Redirect to login, then come back to this join link
      navigate(`/login?redirect=/join/${token}`, { replace: true });
      return;
    }

    if (!token) {
      setStatus('error');
      setErrorMessage('Invalid invite link.');
      return;
    }

    acceptInviteLink(token)
      .then((result) => {
        setWorkspaceName(result.workspace_name);
        setStatus('success');
        setTimeout(() => navigate('/dashboard', { replace: true }), 2000);
      })
      .catch((err) => {
        setStatus('error');
        setErrorMessage(err?.response?.data?.detail || 'This invite link is invalid or has expired.');
      });
  }, [token, user, loading, navigate]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="w-full max-w-md p-8 rounded-xl border border-border bg-card text-center space-y-4">
        {status === 'loading' && (
          <>
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto" />
            <p className="text-muted-foreground text-sm">Joining workspace…</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="text-4xl">✓</div>
            <h1 className="text-xl font-semibold text-foreground">You've joined {workspaceName}!</h1>
            <p className="text-muted-foreground text-sm">Redirecting you to the dashboard…</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="text-4xl">✕</div>
            <h1 className="text-xl font-semibold text-foreground">Unable to join workspace</h1>
            <p className="text-muted-foreground text-sm">{errorMessage}</p>
            <Button variant="outline" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
