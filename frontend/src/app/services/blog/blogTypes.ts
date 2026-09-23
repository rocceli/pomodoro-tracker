/** Mirrors org.pomodoro.service.blog.ReadingProgress. */
export type ReadingProgress = 'UNREAD' | 'IN_PROGRESS' | 'FINISHED';

/** Mirrors org.pomodoro.repository.blog.ReadingProgressFilter. */
export type ReadingProgressFilter = 'ALL' | ReadingProgress;

/**
 * The query parameters of GET /blog/posts. Every filter is optional, and axios leaves out any that
 * are undefined - which is exactly how the backend's Criteria search decides what to filter on.
 */
export interface BlogSearchParams {
  keyword?: string;
  maxReadingMinutes?: number;
  progress?: ReadingProgressFilter;
  page: number;
  size: number;
}

/** Mirrors org.pomodoro.service.blog.PostResponse. */
export interface PostResponse {
  id: number;
  slug: string;
  title: string;
  summary: string;
  /** Only present when a single post is fetched; the list omits it. */
  body?: string;
  authorName: string;
  /** ISO-8601 instant. */
  publishedAt: string;
  wordCount: number;
  estimatedReadingMinutes: number;
  /** Reading time the server has credited to the caller. */
  myActiveSeconds: number;
  myProgress: ReadingProgress;
}
