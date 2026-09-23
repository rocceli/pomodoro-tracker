import type { InputHTMLAttributes, LabelHTMLAttributes } from 'react';
import { cn } from '../../helpers/styles/cn';

export const Input = ({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input
    className={cn(
      'h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25',
      className,
    )}
    {...props}
  />
);

export const Label = ({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn('text-sm font-medium text-subtle-foreground', className)} {...props} />
);
