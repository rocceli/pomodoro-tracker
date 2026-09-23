import type {
  HTMLAttributes,
  TableHTMLAttributes,
  ThHTMLAttributes,
  TdHTMLAttributes,
} from 'react';
import { cn } from '../../helpers/styles/cn';

/**
 * Scrolls sideways inside its own box on a narrow screen instead of widening the page.
 * `className` goes on that box, because what callers adjust is where the table sits.
 */
export const Table = ({ className, ...props }: TableHTMLAttributes<HTMLTableElement>) => (
  <div className={cn('overflow-x-auto rounded-lg border', className)}>
    <table className="w-full border-collapse text-sm" {...props} />
  </div>
);

export const TableHeader = ({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className={cn('bg-background [&_tr]:border-b', className)} {...props} />
);

export const TableBody = ({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
);

export const TableRow = ({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cn('border-b transition-colors hover:bg-accent', className)} {...props} />
);

export const TableHead = ({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    className={cn(
      'px-4 py-2.5 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-subtle-foreground uppercase',
      className,
    )}
    {...props}
  />
);

export const TableCell = ({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn('px-4 py-2.5 whitespace-nowrap tabular-nums', className)} {...props} />
);
