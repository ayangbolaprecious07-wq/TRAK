import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ih-primary)] text-white hover:bg-[var(--ih-primary-hover)] shadow-sm',
  secondary:
    'bg-[var(--ih-primary-soft)] text-[var(--ih-primary)] hover:bg-[var(--ih-primary-tint)]',
  outline:
    'bg-[var(--ih-surface)] text-[var(--ih-primary)] border border-[var(--ih-border)] hover:bg-[var(--ih-surface-muted)]',
  ghost:
    'bg-transparent text-[var(--ih-text-secondary)] hover:bg-[var(--ih-surface-muted)] hover:text-[var(--ih-text)]',
  danger:
    'bg-[var(--ih-danger)] text-white hover:opacity-90 shadow-sm',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 text-xs rounded-xl',
  md: 'min-h-11 px-5 text-sm rounded-2xl',
  lg: 'min-h-12 px-6 text-base rounded-2xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  children,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}