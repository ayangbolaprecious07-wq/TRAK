import { ArrowLeft, Bell, LayoutGrid } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/dexie';
import { useAuth } from '@/features/auth/AuthContext';
import { getInitials } from '@/utils/sanitize';

export function TopHeader() {
  const { user, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = useLiveQuery(
    async () => {
      if (!user) return 0;
      const items = await db.notifications
        .where('user_id')
        .equals(user.id)
        .toArray();
      return items.filter((item) => !item.is_read).length;
    },
    [user?.id],
    0
  );

  const isHome = location.pathname === '/dashboard';
  const initials = getInitials(profile?.full_name) || 'ME';

  const pageTitleMap: Record<string, string> = {
    '/logbook': 'Logbook',
    '/attendance': 'Attendance',
    '/tasks': 'Tasks',
    '/profile': 'Profile',
    '/more': 'More',
    '/supervisors': 'Supervisors',
    '/documents': 'Documents',
    '/reports': 'Reports',
    '/calendar': 'Calendar',
    '/notifications': 'Notifications',
    '/ai-assistant': 'Gemini AI Studio',
  };

  const title = pageTitleMap[location.pathname] ?? 'InternHub';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--ih-border)] bg-[var(--ih-surface)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
        <div className="flex items-center gap-3">
          {isHome ? (
            <Link
              to="/dashboard"
              className="flex items-center gap-2.5 font-extrabold tracking-tight text-[var(--ih-primary)]"
            >
             <img
  src="/icons/ihub_icon_512.png"
  alt=""
  aria-hidden="true"
  className="h-9 w-9 rounded-xl object-cover shadow-sm"
/>
              <span className="text-lg text-[var(--ih-text)]">InternHub</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ih-text)] hover:bg-[var(--ih-surface-muted)]"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h1 className="text-lg font-bold text-[var(--ih-text)]">{title}</h1>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/more"
            aria-label="More sections"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ih-text-secondary)] hover:bg-[var(--ih-surface-muted)] hover:text-[var(--ih-primary)]"
          >
            <LayoutGrid className="h-5 w-5" />
          </Link>

          <Link
            to="/notifications"
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ih-text-secondary)] hover:bg-[var(--ih-surface-muted)] hover:text-[var(--ih-primary)]"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ih-danger)] px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          <Link
            to="/profile"
            aria-label="Profile and settings"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ih-primary)] text-xs font-bold text-white shadow-sm"
          >
            {initials}
          </Link>
        </div>
      </div>
    </header>
  );
}