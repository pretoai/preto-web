import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
} from 'lucide-react';
import AppLayout from '@/components/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getNotifications, acknowledgeAllNotifications, acknowledgeNotification } from '@/services/api';
import type { Notification } from '@/hooks/useNotifications';

function severityIcon(notification: Notification) {
  const severity = notification.severity || notification.type;
  if (severity === 'critical' || severity === 'billing_alert') {
    return <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />;
  }
  if (severity === 'warning' || severity === 'score_declined') {
    return <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0" />;
  }
  if (severity === 'positive' || severity === 'score_improved') {
    return <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />;
  }
  return <Info className="h-4 w-4 text-blue-500 shrink-0" />;
}

function groupByDate(notifications: Notification[]): {
  today: Notification[];
  yesterday: Notification[];
  older: Notification[];
} {
  const today: Notification[] = [];
  const yesterday: Notification[] = [];
  const older: Notification[] = [];
  for (const n of notifications) {
    const d = new Date(n.timestamp);
    if (isToday(d)) today.push(n);
    else if (isYesterday(d)) yesterday.push(n);
    else older.push(n);
  }
  return { today, yesterday, older };
}

function NotificationRow({
  notification,
  onAcknowledge,
}: {
  notification: Notification;
  onAcknowledge: (id: string) => void;
}) {
  const navigate = useNavigate();

  function handleClick() {
    if (!notification.is_read) {
      onAcknowledge(notification.id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
  }

  return (
    <div
      role={notification.link ? 'button' : undefined}
      tabIndex={notification.link ? 0 : undefined}
      onClick={notification.link || !notification.is_read ? handleClick : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      className={`flex items-start gap-3 px-4 py-3 border-b border-border last:border-0 transition-colors duration-150 ${
        notification.link ? 'cursor-pointer hover:bg-muted/50' : ''
      } ${!notification.is_read ? 'bg-blue-50/30 dark:bg-blue-950/20' : ''}`}
    >
      <div className="mt-0.5">{severityIcon(notification)}</div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm ${!notification.is_read ? 'font-medium text-foreground' : 'text-foreground/80'}`}>
          {notification.title}
        </p>
        {notification.message && notification.message !== notification.title && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
            {notification.message}
          </p>
        )}
        <p className="text-xs text-muted-foreground mt-1">
          {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}
        </p>
      </div>
      {!notification.is_read && (
        <div className="mt-1.5 h-2 w-2 rounded-full bg-blue-500 shrink-0" aria-label="Unread" />
      )}
    </div>
  );
}

function NotificationGroup({
  label,
  notifications,
  onAcknowledge,
}: {
  label: string;
  notifications: Notification[];
  onAcknowledge: (id: string) => void;
}) {
  if (notifications.length === 0) return null;
  return (
    <div>
      <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30">
        {label}
      </p>
      {notifications.map((n) => (
        <NotificationRow key={n.id} notification={n} onAcknowledge={onAcknowledge} />
      ))}
    </div>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNotifications(50);
      setNotifications(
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
    } catch {
      // silently fail — bell already shows count
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  async function handleMarkAllRead() {
    setMarkingAll(true);
    try {
      await acknowledgeAllNotifications();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } finally {
      setMarkingAll(false);
    }
  }

  function handleAcknowledge(id: string) {
    acknowledgeNotification(id).catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const groups = groupByDate(notifications);

  return (
    <AppLayout>
      <div className="p-6 space-y-6 max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-muted-foreground mt-1">
                {unreadCount} unread
              </p>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={markingAll}
            >
              Mark all as read
            </Button>
          )}
        </div>

        <div className="border border-border rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Bell className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Alerts, digest summaries, and recommendations will appear here.
              </p>
            </div>
          ) : (
            <>
              <NotificationGroup
                label="Today"
                notifications={groups.today}
                onAcknowledge={handleAcknowledge}
              />
              <NotificationGroup
                label="Yesterday"
                notifications={groups.yesterday}
                onAcknowledge={handleAcknowledge}
              />
              <NotificationGroup
                label="Older"
                notifications={groups.older}
                onAcknowledge={handleAcknowledge}
              />
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
