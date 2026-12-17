import type { ReactNode } from 'react';

type BadgeVariant =
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  primary:
    'bg-[var(--ih-primary-soft)] text-[var(--ih-primary)] border border-[var(--ih-primary-tint)]',
  success:
    'bg-[var(--ih-success-soft)] text-[var(--ih-success)] border border-emerald-500/20',
  warning:
    'bg-[var(--ih-warning-soft)] text-[var(--ih-warning)] border border-amber-500/20',
  danger:
    'bg-[var(--ih-danger-soft)] text-[var(--ih-danger)] border border-rose-500/20',
  neutral:
    'bg-[var(--ih-surface-muted)] text-[var(--ih-text-secondary)] border border-[var(--ih-border)]',
};

export function Badge({
  variant = 'neutral',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-4 ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}