import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  hero?: boolean;
  padded?: boolean;
}

export function Card({
  children,
  hero = false,
  padded = true,
  className = '',
  ...rest
}: CardProps) {
  return (
    <div
      className={`${hero ? 'ih-hero-card' : 'ih-card'} ${padded ? 'p-4 sm:p-5' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}