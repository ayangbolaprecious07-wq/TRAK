import { Bell, CheckCheck } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import {
  markNotificationRead,
  saveUserPreferences,
} from '@/services/dataService';
import { requestBrowserNotificationPermission } from '@/services/notificationService';
import { formatDisplayDate } from '@/utils/internship';

export function NotificationsPage() {
  const { user, preferences } = useAuth();
  const { showToast } = useToast();

  const notifications = useLiveQuery(
    async () => {
      if (!user) return [];
      const rows = await db.notifications
        .where('user_id')
        .equals(user.id)
        .toArray();
      return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    [user?.id],
    []
  );

  const browserPermission =
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'denied';

  const handleEnableBrowserAlerts = async () => {
    if (!user) return;
    const permission = await requestBrowserNotificationPermission();
    const granted = permission === 'granted';
    await saveUserPreferences(user.id, {
      browser_notifications_enabled: granted,
    });
    showToast(
      granted
        ? 'Browser notifications enabled.'
        : 'Browser notifications were not granted. In-app alerts remain active.',
      granted ? 'success' : 'info'
    );
  };

  const togglePref = async (
    key:
      | 'notify_task_deadlines'
      | 'notify_overdue_tasks'
      | 'notify_attendance_reminders'
      | 'notify_milestones'
  ) => {
    if (!user) return;
    const current = preferences?.[key] ?? true;
    await saveUserPreferences(user.id, { [key]: !current });
    showToast('Notification preference updated.', 'success');
  };

  const markAllRead = async () => {
    if (!user) return;
    for (const item of notifications) {
      if (!item.is_read) {
        await markNotificationRead(user.id, item.id);
      }
    }
    showToast('All notifications marked as read.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Notification Preferences */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--ih-text)]">
            Reminder Preferences
          </h2>
          <Badge variant={browserPermission === 'granted' ? 'success' : 'neutral'}>
            Browser: {browserPermission}
          </Badge>
        </div>

        <div className="divide-y divide-[var(--ih-border)] text-xs">
          {(
            [
              {
                key: 'notify_task_deadlines',
                label: 'Upcoming task deadlines',
              },
              {
                key: 'notify_overdue_tasks',
                label: 'Overdue tasks',
              },
              {
                key: 'notify_attendance_reminders',
                label: 'Working-day attendance reminders',
              },
              {
                key: 'notify_milestones',
                label: 'Internship progress milestones',
              },
            ] as const
          ).map((item) => {
            const enabled = preferences?.[item.key] ?? true;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between py-2.5"
              >
                <span className="font-medium text-[var(--ih-text)]">
                  {item.label}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => void togglePref(item.key)}
                  className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
                    enabled ? 'bg-[var(--ih-primary)]' : 'bg-[var(--ih-border)]'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {browserPermission !== 'granted' && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleEnableBrowserAlerts()}
          >
            Request Browser Notification Permission
          </Button>
        )}
      </Card>

      {/* Notification Feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--ih-text)]">
            Activity Alerts
          </h2>
          {notifications.some((n) => !n.is_read) && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ih-primary)] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-5 w-5" />}
            title="No notifications yet"
            description="Useful reminders for task deadlines, overdue items, attendance, and milestones will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {notifications.map((item) => (
              <Card
                key={item.id}
                className={`space-y-1.5 ${
                  item.is_read
                    ? 'opacity-75'
                    : 'border-[var(--ih-primary)]/40 bg-[var(--ih-primary-soft)]/25'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--ih-text)]">
                    {item.title}
                  </h3>
                  <Badge variant={item.is_read ? 'neutral' : 'primary'}>
                    {item.is_read ? 'Read' : 'New'}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--ih-text-secondary)]">
                  {item.message}
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--ih-text-muted)]">
                  <span>{formatDisplayDate(item.created_at.slice(0, 10))}</span>
                  {!item.is_read && user && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(user.id, item.id)}
                      className="font-semibold text-[var(--ih-primary)] hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}