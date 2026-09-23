/**
 * mm:ss for a running clock, and hh:mm:ss once it passes an hour.
 */
const formatClock = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));

  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const pad = (value: number) => String(value).padStart(2, '0');

  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
};

/**
 * "1h 25m" for a total, where the seconds are noise. Falls back to minutes, then to a dash, so a
 * stat tile never shows "0h 0m" for a day with nothing on it.
 */
const formatDuration = (totalSeconds: number): string => {
  if (!totalSeconds) {
    return '0m';
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.round((totalSeconds % 3600) / 60);

  if (hours === 0) {
    return `${minutes}m`;
  }

  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
};

/**
 * "45s" or "3m 20s", for spans short enough that the seconds matter - reading time, a median.
 * Anything past an hour falls back to formatDuration, where they stop mattering.
 */
const formatSeconds = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));

  if (safeSeconds < 60) {
    return `${safeSeconds}s`;
  }

  if (safeSeconds < 3600) {
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;

    return seconds === 0 ? `${minutes}m` : `${minutes}m ${seconds}s`;
  }

  return formatDuration(safeSeconds);
};

const formatDateTime = (isoInstant: string): string =>
  new Date(isoInstant).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

/** "Mon 8" - short enough for a chart axis with a fortnight on it. */
const formatChartDay = (isoDate: string): string => {
  const [year, month, day] = isoDate.split('-').map(Number);
  // Constructed as a local date rather than parsed as an instant: `new Date('2026-09-08')` is
  // midnight UTC, which is the previous day for anybody west of Greenwich.
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
};

const formatPercentage = (rate: number | null): string =>
  rate === null ? '—' : `${Math.round(rate * 100)}%`;

export const timeHelper = {
  formatClock,
  formatDuration,
  formatSeconds,
  formatDateTime,
  formatChartDay,
  formatPercentage,
};
