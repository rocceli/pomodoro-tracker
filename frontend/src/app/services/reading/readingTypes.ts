/** Mirrors org.pomodoro.service.reading.ReadingResponse.EngagementCheck. */
export interface EngagementCheck {
  token: string;
  /** Relative to when the response arrived, so a skewed browser clock cannot misread it. */
  secondsRemaining: number;
  timeoutSeconds: number;
}

/**
 * Mirrors org.pomodoro.service.reading.ReadingResponse. Every reading call answers with one, and the
 * page renders it as it stands: the server has already done the arithmetic.
 */
export interface ReadingResponse {
  id: number;
  postId: number;
  activeSeconds: number;
  secondsRequiredToComplete: number;
  maxScrollPercent: number;
  completionScrollPercent: number;
  completed: boolean;
  completedAt?: string | null;
  /** An engagement check went unanswered past its deadline: no time is being credited. */
  timerPaused: boolean;
  heartbeatIntervalSeconds: number;
  /** Absent unless a check is waiting (the API omits null fields). */
  engagementCheck?: EngagementCheck | null;
  engagementChecksPassed: number;
  engagementChecksMissed: number;
}

/** Mirrors org.pomodoro.service.reading.ReadingSummaryResponse.RecentReading. */
export interface RecentReading {
  postId: number;
  slug: string;
  title: string;
  activeSeconds: number;
  completed: boolean;
  lastReadAt: string;
}

/** Mirrors org.pomodoro.service.reading.ReadingSummaryResponse.MostRead. */
export interface MostRead {
  postId: number;
  slug: string;
  title: string;
  readers: number;
  finishedReaders: number;
  totalActiveSeconds: number;
  medianActiveSeconds: number;
}

/** Mirrors org.pomodoro.service.reading.ReadingSummaryResponse. */
export interface ReadingSummaryResponse {
  postsStarted: number;
  postsFinished: number;
  totalActiveSeconds: number;
  engagementChecksPassed: number;
  engagementChecksMissed: number;
  /** 0.0 - 1.0, absent when no check has been issued yet. */
  engagementRate?: number | null;
  recent: RecentReading[];
  mostRead: MostRead[];
}
