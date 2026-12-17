import {
  BookOpen,
  CalendarCheck2,
  CheckSquare,
  Home,
  User,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/logbook', label: 'Logbook', icon: BookOpen },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck2 },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/profile', label: 'Profile', icon: User },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ih-border)] bg-[var(--ih-surface)]/95 backdrop-blur pb-safe"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-5 px-2 pt-1.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-[var(--ih-primary)]'
                  : 'text-[var(--ih-text-muted)] hover:text-[var(--ih-text-secondary)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[var(--ih-primary-soft)]' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}