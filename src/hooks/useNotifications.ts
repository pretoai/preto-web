import { useState, useEffect, useCallback } from 'react';

export interface Notification {
  id: string;
  type: 'alert' | 'recommendation' | 'error' | 'info';
  message: string;
  timestamp: string;
  is_read: boolean;
  link?: string;
}

/**
 * Hook for managing notifications with polling
 * Fetches unread count and recent notifications from the API
 *
 * @example
 * const { unreadCount, recentNotifications, acknowledgeNotification, acknowledgeAll } = useNotifications();
 */
export function useNotifications() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    try {
      // TODO: Replace with actual API call when backend endpoint is ready
      // const response = await api.get('/notifications/unread-count');
      // setUnreadCount(response.data.count);

      // Mock data for now
      setUnreadCount(3);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  }, []);

  const fetchRecentNotifications = useCallback(async () => {
    setLoading(true);
    try {
      // TODO: Replace with actual API call when backend endpoint is ready
      // const response = await api.get('/notifications/recent?limit=5');
      // setRecentNotifications(response.data.notifications);

      // Mock data for now
      setRecentNotifications([
        {
          id: '1',
          type: 'alert',
          message: 'Monthly budget threshold reached (90%)',
          timestamp: new Date(Date.now() - 300000).toISOString(), // 5 min ago
          is_read: false,
          link: '/alerts',
        },
        {
          id: '2',
          type: 'recommendation',
          message: 'New cost optimization recommendation available',
          timestamp: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
          is_read: false,
          link: '/recommendations',
        },
        {
          id: '3',
          type: 'info',
          message: 'Your workspace was successfully upgraded to Pro',
          timestamp: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
          is_read: true,
        },
      ]);
    } catch (error) {
      console.error('Failed to fetch recent notifications:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const acknowledgeNotification = useCallback(async (notificationId: string) => {
    try {
      // TODO: Replace with actual API call when backend endpoint is ready
      // await api.post(`/notifications/${notificationId}/acknowledge`);

      // Update local state optimistically
      setRecentNotifications(prev =>
        prev.map(notif =>
          notif.id === notificationId ? { ...notif, is_read: true } : notif
        )
      );

      // Refresh count
      await fetchUnreadCount();
      await fetchRecentNotifications();
    } catch (error) {
      console.error('Failed to acknowledge notification:', error);
    }
  }, [fetchUnreadCount, fetchRecentNotifications]);

  const acknowledgeAll = useCallback(async () => {
    try {
      // TODO: Replace with actual API call when backend endpoint is ready
      // await api.post('/notifications/acknowledge-all');

      // Update local state optimistically
      setRecentNotifications(prev =>
        prev.map(notif => ({ ...notif, is_read: true }))
      );
      setUnreadCount(0);

      // Refresh data
      await fetchUnreadCount();
      await fetchRecentNotifications();
    } catch (error) {
      console.error('Failed to acknowledge all notifications:', error);
    }
  }, [fetchUnreadCount, fetchRecentNotifications]);

  // Initial fetch
  useEffect(() => {
    fetchUnreadCount();
    fetchRecentNotifications();
  }, [fetchUnreadCount, fetchRecentNotifications]);

  // Poll for unread count every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 60000); // 60 seconds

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
