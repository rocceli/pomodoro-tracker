import { cn } from '../../../helpers/styles/cn';
import { Button } from '../../ui/Button';

/**
 * The "still reading?" button. Shown while an engagement check waits for an answer, and after its
 * deadline, when the clock has stopped and pressing it is how reading starts counting again.
 *
 * Fixed to the bottom of the viewport, where it is seen wherever the reader has scrolled to.
 */
export const EngagementPrompt = ({
  secondsLeft,
  isStopped,
  onConfirm,
  busy,
}: {
  secondsLeft: number | null;
  isStopped: boolean;
  onConfirm: () => void;
  busy: boolean;
}) => (
  <div
    className={cn(
      'fixed bottom-5 left-1/2 z-20 flex w-[min(calc(100%-2rem),32rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-xl border bg-card px-4 py-3.5 text-[0.9375rem] shadow-2xl',
      isStopped ? 'border-destructive' : 'border-primary',
    )}
    data-testid="engagement-prompt"
    role="region"
    aria-live="polite"
    aria-label="Engagement check"
  >
    {isStopped ? (
      <span>Reading time is paused, because the check below went unanswered.</span>
    ) : (
      <span>
        Still reading? Press within{' '}
        <strong className="font-mono tabular-nums">{secondsLeft}s</strong> to keep the clock
        running.
      </span>
    )}

    <Button onClick={onConfirm} disabled={busy}>
      {isStopped ? 'Resume reading' : "I'm still reading"}
    </Button>
  </div>
);
