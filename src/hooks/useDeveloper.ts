/**
 * Custom hooks for the Developer Intelligence dashboard.
 * Follows the useDashboard.ts pattern: local state + useEffect polling.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  getDevOverview,
  getDevSessions,
  getDevSessionDetail,
  getDevTools,
  getDevRecommendations,
  getDevDigest,
  getDevQuota,
  getDeveloperProfile,
  updateDeveloperProfile,
  updateDeveloperTools,
  dismissDevRecommendation,
} from '@/services/api';
import type {
  DevOverviewResponse,
  DevSessionListItem,
  DevSessionDetail,
  DevToolBreakdown,
  DevRecommendationResponse,
  DevDigestResponse,
  DevQuotaResponse,
  DeveloperProfileResponse,
  DeveloperProfileUpdate,
  ToolConfigRequest,
} from '@/types/developer';

// ---------------------------------------------------------------------------
// Overview (60s auto-refresh)
// ---------------------------------------------------------------------------

export function useDevOverview() {
  const [data, setData] = useState<DevOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getDevOverview());
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
    const id = setInterval(fetch, 60_000);
    return () => clearInterval(id);
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export function useDevSessions(params?: {
  tool?: string;
  days?: number;
  page?: number;
  page_size?: number;
}) {
  const [data, setData] = useState<DevSessionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getDevSessions(params));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [params?.tool, params?.days, params?.page, params?.page_size]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

export function useDevSessionDetail(sessionId: string | null) {
  const [data, setData] = useState<DevSessionDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    if (!sessionId) return;
    try {
      setLoading(true);
      setError(null);
      setData(await getDevSessionDetail(sessionId));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

export function useDevTools() {
  const [data, setData] = useState<DevToolBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getDevTools());
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------------

export function useDevRecommendations(status?: string) {
  const [data, setData] = useState<DevRecommendationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getDevRecommendations(status));
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const dismiss = useCallback(
    async (id: number, reason?: string) => {
      await dismissDevRecommendation(id, reason);
      setData((prev) => prev.filter((r) => r.id !== id));
    },
    [],
  );

  return { data, loading, error, refetch: fetch, dismiss };
}

// ---------------------------------------------------------------------------
// Quota (30min refresh)
// ---------------------------------------------------------------------------

export function useDevQuota() {
  const [data, setData] = useState<DevQuotaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getDevQuota());
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
    const id = setInterval(fetch, 30 * 60_000);
    return () => clearInterval(id);
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Digest
// ---------------------------------------------------------------------------

export function useDevDigest() {
  const [data, setData] = useState<DevDigestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getDevDigest());
    } catch (e) {
      if ((e as any)?.response?.status === 404) {
        setData(null); // No digest yet — not an error
      } else {
        setError(e as Error);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Developer profile with update mutation
// ---------------------------------------------------------------------------

export function useDeveloperProfile() {
  const [data, setData] = useState<DeveloperProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getDeveloperProfile());
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const update = useCallback(async (updates: DeveloperProfileUpdate) => {
    setUpdating(true);
    try {
      const updated = await updateDeveloperProfile(updates);
      setData(updated);
      return updated;
    } finally {
      setUpdating(false);
    }
  }, []);

  const updateTool = useCallback(async (config: ToolConfigRequest) => {
    setUpdating(true);
    try {
      const updated = await updateDeveloperTools(config);
      setData(updated);
      return updated;
    } finally {
      setUpdating(false);
    }
  }, []);

  return { data, loading, updating, error, refetch: fetch, update, updateTool };
}
