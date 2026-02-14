import { useState, useEffect } from 'react';
import { getRequests } from '@/services/api';
import type { PaginatedResponse } from '@/lib/http/types';
import type { Request } from '@/types';

interface UseLogsParams {
  offset?: number;
  limit?: number;
  model?: string;
  feature?: string;
  user_id?: string;
  environment?: string;
  status_code?: number;
  cost_min?: number;
  cost_max?: number;
  start_date?: string;
  end_date?: string;
  search?: string;
}

export function useLogs(params: UseLogsParams = {}) {
  const [data, setData] = useState<PaginatedResponse<Request>>({
    items: [],
    total: 0,
    page: 1,
    page_size: params.limit || 100,
    total_pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getRequests(params);
      setData(response);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [
    params.offset,
    params.limit,
    params.model,
    params.feature,
    params.user_id,
    params.environment,
    params.status_code,
    params.cost_min,
    params.cost_max,
    params.start_date,
    params.end_date,
    params.search,
  ]);

  const loadMore = () => {
    if (data.page < data.total_pages) {
      // Increment offset
      fetchLogs();
    }
  };

  return {
    data,
    loading,
    error,
    loadMore,
    refresh: fetchLogs,
  };
}
