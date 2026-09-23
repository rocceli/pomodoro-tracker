import type { TooltipProps } from 'recharts';
import { timeHelper } from '../../../helpers/time/timeHelper';

/**
 * Recharts' default tooltip prints the raw dataKey and value. This one names the day and gives the
 * duration in the same words the stat tiles use, so the chart and the tiles read as one thing.
 */
export const FocusTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload as { focusSeconds: number; completedSessions: number };

  return (
    <div className="flex flex-col gap-0.5 rounded-lg border bg-card px-3 py-2 text-[0.8125rem] text-foreground shadow-lg">
      <strong>{label}</strong>
      <span>{timeHelper.formatDuration(point.focusSeconds)} focused</span>
      <span className="text-muted-foreground">
        {point.completedSessions} {point.completedSessions === 1 ? 'session' : 'sessions'}
      </span>
    </div>
  );
};
