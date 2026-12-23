import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import './StartupScreen.css';

export function StartupScreen({ children }: { children: ReactNode }) {
  const { loading } = useAuth();
  const [introFinished, setIntroFinished] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroFinished(true), 2400);
    return () => window.clearTimeout(timer);
  }, []);

  if (introFinished && !loading) return <>{children}</>;

  return (
    <div className="trak-startup" role="status" aria-label="Loading TRAK">
      <div className="trak-startup-content">
        <div className="trak-startup-brand" aria-hidden="true">
          <img className="trak-startup-mark" src="/icons/trak-mark.png" alt="" />
          <span className="trak-startup-name">TRAK</span>
        </div>
        {loading && (
          <div className="trak-startup-loading">
            <span className="trak-startup-spinner" aria-hidden="true" />
            <span>Loading your workspace...</span>
          </div>
        )}
      </div>
    </div>
  );
}
