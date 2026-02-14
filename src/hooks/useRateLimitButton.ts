import { useState, useEffect, useCallback } from 'react';

/**
 * Hook for handling rate-limited form buttons with countdown timer
 * @returns Object with rate limit state and handlers
 *
 * @example
 * const { isRateLimited, handleRateLimit, countdown } = useRateLimitButton();
 *
 * // In your API call error handler:
 * if (error.response?.status === 429) {
 *   const retryAfter = error.response.headers['retry-after'] || 60;
 *   handleRateLimit(Number(retryAfter));
 * }
 *
 * // In your button:
 * <Button disabled={isRateLimited}>
 *   {isRateLimited ? `Try again in ${countdown}` : 'Submit'}
 * </Button>
 */
export function useRateLimitButton() {
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  useEffect(() => {
    if (!isRateLimited || secondsRemaining <= 0) {
      return;
    }

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsRateLimited(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRateLimited, secondsRemaining]);

  const handleRateLimit = useCallback((retryAfterSeconds: number) => {
    setIsRateLimited(true);
    setSecondsRemaining(retryAfterSeconds);
  }, []);

  const formatCountdown = useCallback(() => {
    const mins = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, [secondsRemaining]);

  return {
    isRateLimited,
    handleRateLimit,
    countdown: formatCountdown(),
    secondsRemaining,
  };
}
