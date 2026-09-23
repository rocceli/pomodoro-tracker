import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/Button';

export const Pagination = ({
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
  children,
}: {
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
  /** What sits between the buttons: the page count, in each screen's own words. */
  children: ReactNode;
}) => (
  <div className="mt-4 flex items-center justify-between gap-4">
    <Button variant="outline" size="sm" onClick={onPrevious} disabled={!hasPrevious}>
      <ChevronLeft aria-hidden />
      Previous
    </Button>

    <span className="text-center text-sm text-muted-foreground">{children}</span>

    <Button variant="outline" size="sm" onClick={onNext} disabled={!hasNext}>
      Next
      <ChevronRight aria-hidden />
    </Button>
  </div>
);
