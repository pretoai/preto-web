import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !validateEmail(email)) {
      toast({
        title: 'Invalid email',
        description: 'Please enter a valid email address',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-[440px] border-gray-200 shadow-md">
        <CardContent className="pt-10 pb-10 px-10">
          {!submitted ? (
            <>
              {/* Logo */}
              <div className="text-center mb-8">
                <h1 className="text-gray-900 text-xl font-bold">◆ Preto.ai</h1>
              </div>

              {/* Heading */}
              <div className="text-center mb-6">
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  Reset your password
                </h2>
                <p className="text-sm text-gray-500">
                  Enter your email and we'll send you a reset link.
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                    Email address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="jane@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoFocus
                    className="mt-1.5"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-brand-primary hover:bg-brand-primary-hover text-white"
                  disabled={loading || !email}
                >
                  {loading ? 'Sending...' : 'Send reset link'}
                </Button>
              </form>

              {/* Footer */}
              <div className="mt-4 text-center">
                <Link
                  to="/login"
                  className="text-sm text-gray-500 hover:text-brand-primary"
                >
                  ← Back to log in
                </Link>
              </div>
            </>
          ) : (
            <>
              {/* Success State */}
              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>

                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  Check your email
                </h2>

                <p className="text-sm text-gray-500 mb-2">
                  If an account exists for <strong>{email}</strong>, we've sent a reset link.
                  It expires in 1 hour.
                </p>

                <p className="text-xs text-gray-400 mb-6">
                  Didn't receive it? Check your spam folder or{' '}
                  <button
                    onClick={() => setSubmitted(false)}
                    className="text-brand-primary hover:underline"
                  >
                    try again
                  </button>
                  .
                </p>

                <Link
                  to="/login"
                  className="text-sm text-gray-500 hover:text-brand-primary"
                >
                  ← Back to log in
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
