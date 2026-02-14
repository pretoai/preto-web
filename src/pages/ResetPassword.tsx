import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import AuthSplitPanel from '@/components/auth/AuthSplitPanel';
import PasswordInput from '@/components/auth/PasswordInput';
import { AuthService } from '@/services/auth';
import { API_CONFIG } from '@/config/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [invalidToken, setInvalidToken] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      setInvalidToken(true);
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: 'Passwords don\'t match',
        description: 'Please make sure both passwords are the same',
        variant: 'destructive',
      });
      return;
    }

    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      toast({
        title: 'Password too weak',
        description: 'Password must be at least 8 characters with 1 uppercase and 1 number',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      if (!API_CONFIG.useMockData) {
        await AuthService.resetPasswordAPI(token, password);
      }

      toast({
        title: 'Password reset successful',
        description: 'You can now log in with your new password',
      });

      setTimeout(() => navigate('/login'), 2000);
    } catch (error: any) {
      if (error.statusCode === 400 || error.message?.includes('invalid') || error.message?.includes('expired')) {
        setInvalidToken(true);
      } else {
        toast({
          title: 'Reset failed',
          description: error.message || 'Something went wrong',
          variant: 'destructive',
        });
      }
      setLoading(false);
    }
  };

  if (!token || invalidToken) {
    return (
      <div className="min-h-screen flex">
        <AuthSplitPanel />
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
          <div className="w-full max-w-[440px] text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">Invalid or expired link</h2>
            <p className="text-gray-600 mb-8">This password reset link is invalid or has expired.</p>
            <Link to="/forgot-password">
              <Button className="w-full h-11 bg-brand-primary">Request new reset link</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <AuthSplitPanel />
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-[440px]">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900">Set new password</h2>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="password">New password</Label>
              <div className="mt-1.5">
                <PasswordInput value={password} onChange={setPassword} placeholder="At least 8 characters" showRequirements={true} />
              </div>
            </div>
            <div>
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <div className="mt-1.5">
                <PasswordInput value={confirmPassword} onChange={setConfirmPassword} placeholder="Re-enter your password" showRequirements={false} />
              </div>
            </div>
            <Button type="submit" className="w-full h-11 bg-brand-primary" disabled={loading || !password || !confirmPassword}>
              {loading ? 'Resetting...' : 'Reset password'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
