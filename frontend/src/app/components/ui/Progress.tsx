import type { HTMLAttributes } from 'react';
import { cn } from '../../helpers/styles/cn';

type ProgressProps = HTMLAttributes<HTMLDivElement> & {
  /** 0 to 1. */
  value: number;
};

export const Progress = ({ value, className, ...props }: ProgressProps) => (
  <div
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value * 100)}
    className={cn(
      'h-1.5 w-full overflow-hidden rounded-full bg-accent ring-1 ring-border',
      className,
    )}
    {...props}
  >
    <div
      className="h-full rounded-full bg-primary transition-[width] duration-250 ease-linear"
      style={{ width: `${value * 100}%` }}
    />
  </div>
);
