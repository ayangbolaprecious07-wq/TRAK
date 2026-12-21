import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { BottomNav, DesktopSidebar } from './BottomNav';
import { TopHeader } from './TopHeader';

export function AppShell() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { status, pendingCount, conflicts, triggerSync } = useOfflineSync(
    user?.id
  );

  return (
    <div className="trak-shell min-h-dvh bg-[var(--ih-bg)] text-[var(--ih-text)]">
      <DesktopSidebar />
      <div className="trak-workspace">
      <TopHeader />

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-4 lg:pb-8 sm:px-6">
        <OfflineBanner
          status={status}
          pendingCount={pendingCount}
          conflictCount={conflicts.length}
          onSyncNow={() => void triggerSync(true)}
        />
        <div key={pathname} className="page-content"><Outlet /></div>
      </main>

      </div>
      <BottomNav />
    </div>
  );
}

