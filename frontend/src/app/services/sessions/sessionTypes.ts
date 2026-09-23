/** Mirrors org.pomodoro.domain.session.SessionType. */
export type SessionType = 'WORK' | 'SHORT_BREAK' | 'LONG_BREAK';

/** Mirrors org.pomodoro.domain.session.SessionStatus. */
export type SessionStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ABANDONED';

/** Mirrors org.pomodoro.service.session.StartSessionRequest. Note the absence of a start time. */
export interface StartSessionRequest {
  type: SessionType;
  plannedDurationSeconds: number;
}

/** Mirrors org.pomodoro.service.session.SessionResponse. */
export interface SessionResponse {
  id: number;
  type: SessionType;
  status: SessionStatus;
  plannedDurationSeconds: number;
  /** ISO-8601 instant, set by the server. */
  startedAt: string;
  endedAt: string | null;
  elapsedSeconds: number | null;
  /** Total of the pauses that have already ended. Server maintained. */
  accumulatedPausedSeconds: number;
  /**
   * When the pause in progress began, or absent when the session is not paused. Optional rather
   * than `| null` because the API omits null fields (spring.jackson.default-property-inclusion).
   */
  pausedAt?: string | null;
}

/** Mirrors org.pomodoro.service.shared.PageResponse. */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
