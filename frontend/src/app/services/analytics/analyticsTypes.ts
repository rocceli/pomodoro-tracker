/** Mirrors org.pomodoro.service.analytics.DailyTotal. */
export interface DailyTotal {
  /** ISO-8601 local date, already bucketed in the zone that was asked for. */
  date: string;
  focusSeconds: number;
  completedSessions: number;
}

/** Mirrors org.pomodoro.service.analytics.WeeklyTotal. */
export interface WeeklyTotal {
  weekStart: string;
  focusSeconds: number;
  completedSessions: number;
}

/** Mirrors org.pomodoro.service.analytics.AnalyticsResponse. */
export interface AnalyticsResponse {
  zoneId: string;
  todayFocusSeconds: number;
  weekFocusSeconds: number;
  totalFocusSeconds: number;
  currentStreakDays: number;
  longestStreakDays: number;
  completedSessions: number;
  abandonedSessions: number;
  /** Null, not zero, when nothing has finished yet. */
  completionRate: number | null;
  daily: DailyTotal[];
  weekly: WeeklyTotal[];
}
