import type { ReactNode } from 'react';
import { Card } from './Card';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center justify-center py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ih-primary-soft)] text-[var(--ih-primary)]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[var(--ih-text)]">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-[var(--ih-text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}