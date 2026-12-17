import { Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { BottomNav } from './BottomNav';
import { TopHeader } from './TopHeader';

export function AppShell() {
  const { user } = useAuth();
  const { status, pendingCount, conflicts, triggerSync } = useOfflineSync(
    user?.id
  );

  return (
    <div className="min-h-dvh bg-[var(--ih-bg)] text-[var(--ih-text)]">
      <TopHeader />

      <main className="mx-auto max-w-4xl px-4 pb-24 pt-4 sm:px-6">
        <OfflineBanner
          status={status}
          pendingCount={pendingCount}
          conflictCount={conflicts.length}
          onSyncNow={() => void triggerSync(true)}
        />
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
}