import type { BlogSearchParams } from '../services/blog/blogTypes';

/**
 * One place for the cache keys, so an invalidation after a mutation cannot miss a query because
 * somebody wrote the key slightly differently.
 */
export const queryKeys = {
  activeSession: ['sessions', 'active'] as const,
  sessionHistory: (page: number, size: number) => ['sessions', 'history', page, size] as const,
  analytics: (days: number) => ['analytics', days] as const,
  blogPosts: (params: BlogSearchParams) => ['blog', 'posts', params] as const,
  blogPost: (slug: string) => ['blog', 'post', slug] as const,
  readingSummary: ['reading', 'summary'] as const,

  /** Everything a finished session changes. */
  sessions: ['sessions'] as const,
  analyticsAll: ['analytics'] as const,

  /** Everything time spent reading changes: every post's progress, and the reading totals. */
  blogAll: ['blog'] as const,
  readingAll: ['reading'] as const,
};
