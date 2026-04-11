import { useState, useEffect, useCallback } from 'react';
import {
  getUnreadCount,
  getRecentNotifications,
  acknowledgeNotification as apiAcknowledgeNotification,
  acknowledgeAllNotifications,
} from '@/services/api';

export interface Notification {
  id: string;
  type: 'alert' | 'recommendation' | 'error' | 'info' | string;
  severity?: 'critical' | 'warning' | 'info' | 'positive' | string;
  title: string;
  message: string;
  timestamp: string;
  is_read: boolean;
  link?: string;
}

export function useNotifications() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const data = await getUnreadCount();
      setUnreadCount(data.count || 0);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  }, []);

  const fetchRecentNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getRecentNotifications(5);
      setRecentNotifications(
        (data || []).map((n: any) => ({
          id: String(n.id),
          type: n.type || 'info',
          severity: n.severity,
          title: n.title || n.message || '',
          message: n.message || n.title || '',
          timestamp: n.created_at || n.timestamp || new Date().toISOString(),
          is_read: n.is_read ?? n.acknowledged ?? false,
          link: n.link,
        }))
      );
    } catch (error) {
      console.error('Failed to fetch recent notifications:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const acknowledgeNotification = useCallback(async (notificationId: string) => {
    try {
      await apiAcknowledgeNotification(notificationId);
      setRecentNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      await fetchUnreadCount();
    } catch (error) {
      console.error('Failed to acknowledge notification:', error);
    }
  }, [fetchUnreadCount]);

  const acknowledgeAll = useCallback(async () => {
    try {
      await acknowledgeAllNotifications();
      setRecentNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to acknowledge all notifications:', error);
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    fetchRecentNotifications();
  }, [fetchUnreadCount, fetchRecentNotifications]);

  useEffect(() => {
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  return {
    unreadCount,
    recentNotifications,
    loading,
    acknowledgeNotification,
    acknowledgeAll,
    refresh: fetchRecentNotifications,
  };
}
