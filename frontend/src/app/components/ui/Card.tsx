import type { HTMLAttributes } from 'react';
import { cn } from '../../helpers/styles/cn';

export const Card = ({ className, ...props }: HTMLAttributes<HTMLElement>) => (
  <section className={cn('rounded-xl border bg-card p-5 shadow-sm sm:p-7', className)} {...props} />
);

export const CardTitle = ({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) => (
  <h1 className={cn('text-2xl font-semibold tracking-tight', className)} {...props} />
);

export const CardDescription = ({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('mt-1 text-sm text-muted-foreground', className)} {...props} />
);

/** A second-level heading inside a card: the name of a chart or a table below it. */
export const SectionTitle = ({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) => (
  <h2
    className={cn('mt-8 mb-3 text-sm font-semibold text-subtle-foreground', className)}
    {...props}
  />
);

/** The closing "why it works this way" note most screens end with. */
export const Footnote = ({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) => (
  <p
    className={cn('mt-8 border-t pt-4 text-sm leading-relaxed text-muted-foreground', className)}
    {...props}
  />
);
