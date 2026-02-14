import { toast as sonnerToast } from 'sonner';

/**
 * Toast notification utilities using Sonner
 * Provides success, error, loading, and promise-based toast notifications
 */
export const toast = {
  success: (message: string) => sonnerToast.success(message),
  error: (message: string) => sonnerToast.error(message),
  loading: (message: string) => sonnerToast.loading(message),
  info: (message: string) => sonnerToast.info(message),
  promise: <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string;
      error: string;
    }
  ) => sonnerToast.promise(promise, messages),
};
