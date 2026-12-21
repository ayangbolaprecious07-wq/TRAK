import { Bell, BookOpen, CalendarDays, CheckSquare, Grid2X2, Home, User } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/logbook', label: 'Logbook', icon: BookOpen },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/profile', label: 'Profile', icon: User },
] as const;

export function BottomNav() {
  const { pathname } = useLocation();
  const activeIndex = NAV_ITEMS.findIndex(({ to }) =>
    pathname === to || pathname.startsWith(to + '/')
  );

  return (
    <nav aria-label="Primary navigation" className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ih-border)] bg-[var(--ih-surface)]/95 pb-[max(2px,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="relative mx-auto grid max-w-4xl grid-cols-4 pt-1">
        {activeIndex >= 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[-6px] h-10 w-10 -translate-x-1/2 rounded-full border-2 border-[var(--ih-surface)] bg-[var(--ih-primary)] shadow-md transition-[left] duration-300 ease-out motion-reduce:transition-none"
            style={{ left: `${((activeIndex + 0.5) / NAV_ITEMS.length) * 100}%` }}
          />
        )}
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} viewTransition className={({ isActive }) =>
            `relative z-10 flex min-h-[44px] flex-col items-center justify-start gap-0 pb-0.5 text-[10px] font-semibold transition-colors duration-200 ${isActive ? 'text-[var(--ih-primary)]' : 'text-[var(--ih-text-muted)] hover:text-[var(--ih-text-secondary)]'}`
          }>
            {({ isActive }) => (
              <>
                <span className={`flex h-7 w-10 items-center justify-center transition-transform duration-300 motion-reduce:transition-none ${isActive ? '-translate-y-1 text-white' : ''}`}>
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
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



export function DesktopSidebar() {
  const secondary = [
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/more', label: 'More sections', icon: Grid2X2 },
  ];
  return (
    <aside className="trak-sidebar hidden lg:flex" aria-label="Desktop navigation">
      <div className="trak-sidebar-brand">
        <img src="/icons/trak-512.png" alt="" className="h-10 w-10 rounded-xl" />
        <span>TRAK</span>
      </div>
      <p className="trak-sidebar-label">Workspace</p>
      <nav className="space-y-1" aria-label="Workspace">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} viewTransition className={({ isActive }) => 'trak-sidebar-link' + (isActive ? ' is-active' : '')}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>
      <p className="trak-sidebar-label">Explore</p>
      <nav className="space-y-1" aria-label="Explore">
        {secondary.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} viewTransition className={({ isActive }) => 'trak-sidebar-link' + (isActive ? ' is-active' : '')}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>
      <div className="trak-sidebar-footer">Internship workspace</div>
    </aside>
  );
}
