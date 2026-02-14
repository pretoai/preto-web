import { useState, useEffect } from 'react';
import { getKPIData } from '@/services/api';
import type { KPIData } from '@/types';

interface UseDashboardParams {
  startDate?: string;
  endDate?: string;
  modelFilter?: string;
}

export function useDashboard({ startDate, endDate, modelFilter }: UseDashboardParams = {}) {
  const [data, setData] = useState<KPIData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (modelFilter) params.model = modelFilter;

      const kpiData = await getKPIData(params);
      setData(kpiData);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [startDate, endDate, modelFilter]);

  return {
    data,
    loading,
    error,
    refetch: fetchDashboard,
  };
}
