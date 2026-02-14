import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export default function VerificationBanner() {
  const { user, resendVerificationEmail } = useAuth();
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const { toast } = useToast();

  // Don't show if email is already verified
  if (!user || user.email_verified) {
    return null;
  }

  const handleResend = async () => {
    setLoading(true);

    const { error } = await resendVerificationEmail();

    if (error) {
      toast({
        title: 'Failed to send',
        description: error.message || 'Could not resend verification email',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Email sent',
        description: `Verification email sent to ${user.email}`,
      });

      // Start 60s cooldown
      setCooldown(60);
      const interval = setInterval(() => {
        setCooldown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    setLoading(false);
  };

  return (
    <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <svg className="w-5 h-5 text-yellow-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-sm text-yellow-800">
            <span className="font-medium">Please verify your email address.</span> Check your inbox for the verification link.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleResend}
          disabled={loading || cooldown > 0}
          className="border-yellow-300 bg-white hover:bg-yellow-50 text-yellow-800"
        >
          {loading ? 'Sending...' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend verification email'}
        </Button>
      </div>
    </div>
  );
}
