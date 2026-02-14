import { Button, ButtonProps } from '@/components/ui/button';
import { useRateLimitButton } from '@/hooks/useRateLimitButton';
import { Loader2 } from 'lucide-react';

interface RateLimitedButtonProps extends ButtonProps {
  isLoading?: boolean;
  loadingText?: string;
}

/**
 * Button component with built-in rate limit handling
 * Automatically disables and shows countdown when rate limited
 *
 * @example
 * const { handleRateLimit } = useRateLimitButton();
 *
 * const handleSubmit = async () => {
 *   try {
 *     await api.submitForm();
 *   } catch (error) {
 *     if (error.response?.status === 429) {
 *       const retryAfter = error.response.headers['retry-after'] || 60;
 *       handleRateLimit(Number(retryAfter));
 *     }
 *   }
 * };
 */
export function RateLimitedButton({
  children,
  isLoading = false,
  loadingText = 'Loading...',
  disabled,
  ...props
}: RateLimitedButtonProps) {
  const { isRateLimited, countdown } = useRateLimitButton();

  return (
    <Button
      disabled={disabled || isLoading || isRateLimited}
      {...props}
    >
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {isRateLimited
        ? `Try again in ${countdown}`
        : isLoading
        ? loadingText
        : children}
    </Button>
  );
}
