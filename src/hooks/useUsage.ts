import { useState, useEffect } from 'react';
import {
  getUsageByModel,
  getUsageByProvider,
  getUsageByFeature,
  getUsageByUser,
  getUsageByDay,
  getUsageByHour,
} from '@/services/api';
import type { UsageBreakdown, DailySpend } from '@/types';

type ViewType = 'model' | 'provider' | 'feature' | 'user' | 'day' | 'hour';

interface UseUsageParams {
  view: ViewType;
  startDate?: string;
  endDate?: string;
}

export function useUsage({ view, startDate, endDate }: UseUsageParams) {
  const [data, setData] = useState<UsageBreakdown[] | DailySpend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchUsage = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        start_date: startDate,
        end_date: endDate,
      };

      let result;
      switch (view) {
        case 'model':
          result = await getUsageByModel(params);
          break;
        case 'provider':
          result = await getUsageByProvider(params);
          break;
        case 'feature':
          result = await getUsageByFeature(params);
          break;
        case 'user':
          result = await getUsageByUser(params);
          break;
        case 'day':
          result = await getUsageByDay(params);
          break;
        case 'hour':
          result = await getUsageByHour(params);
          break;
        default:
          result = await getUsageByModel(params);
      }

      setData(result);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsage();
  }, [view, startDate, endDate]);

  return {
    data,
    loading,
    error,
    refresh: fetchUsage,
  };
}
