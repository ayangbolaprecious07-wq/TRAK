import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
} from 'react';

interface BaseFieldProps {
  label: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

type InputProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightElement, className = '', id, ...rest }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={fieldId}
          className="block text-xs font-semibold tracking-wide text-[var(--ih-text-secondary)]"
        >
          {label}
        </label>
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 text-[var(--ih-text-muted)]">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={fieldId}
            aria-invalid={Boolean(error)}
            className={`min-h-11 w-full rounded-2xl border bg-[var(--ih-surface)] px-3.5 py-2.5 text-sm text-[var(--ih-text)] placeholder:text-[var(--ih-text-muted)] transition-colors focus:border-[var(--ih-primary)] focus:outline-none ${
              leftIcon ? 'pl-10' : ''
            } ${rightElement ? 'pr-10' : ''} ${
              error
                ? 'border-[var(--ih-danger)]'
                : 'border-[var(--ih-border)]'
            } ${className}`}
            {...rest}
          />
          {rightElement && (
            <span className="absolute right-3 flex items-center">
              {rightElement}
            </span>
          )}
        </div>
        {error ? (
          <p className="text-xs font-medium text-[var(--ih-danger)]" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="text-xs text-[var(--ih-text-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';

type TextareaProps = BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className = '', id, ...rest }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={fieldId}
          className="block text-xs font-semibold tracking-wide text-[var(--ih-text-secondary)]"
        >
          {label}
        </label>
        <textarea
          ref={ref}
          id={fieldId}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-2xl border bg-[var(--ih-surface)] px-3.5 py-2.5 text-sm text-[var(--ih-text)] placeholder:text-[var(--ih-text-muted)] transition-colors focus:border-[var(--ih-primary)] focus:outline-none ${
            error ? 'border-[var(--ih-danger)]' : 'border-[var(--ih-border)]'
          } ${className}`}
          {...rest}
        />
        {error ? (
          <p className="text-xs font-medium text-[var(--ih-danger)]" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="text-xs text-[var(--ih-text-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

type SelectProps = BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, children, className = '', id, ...rest }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={fieldId}
          className="block text-xs font-semibold tracking-wide text-[var(--ih-text-secondary)]"
        >
          {label}
        </label>
        <select
          ref={ref}
          id={fieldId}
          aria-invalid={Boolean(error)}
          className={`min-h-11 w-full rounded-2xl border bg-[var(--ih-surface)] px-3.5 py-2.5 text-sm text-[var(--ih-text)] transition-colors focus:border-[var(--ih-primary)] focus:outline-none ${
            error ? 'border-[var(--ih-danger)]' : 'border-[var(--ih-border)]'
          } ${className}`}
          {...rest}
        >
          {children}
        </select>
        {error ? (
          <p className="text-xs font-medium text-[var(--ih-danger)]" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="text-xs text-[var(--ih-text-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Select.displayName = 'Select';