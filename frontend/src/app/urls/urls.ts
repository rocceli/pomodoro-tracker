/**
 * Every endpoint the frontend knows about, in one place.
 *
 * Paths are never written inline at a call site: a backend rename is then one edit here rather
 * than a search through the components. Path parameters use a `:name` placeholder and are replaced
 * by the service that owns them.
 */
export enum Url {
  // Auth ==========================================================================================
  REGISTER_URL = '/auth/register',
  LOGIN_URL = '/auth/login',

  // Sessions ======================================================================================
  SESSIONS_URL = '/sessions',
  ACTIVE_SESSION_URL = '/sessions/active',
  PAUSE_SESSION_URL = '/sessions/:sessionId/pause',
  RESUME_SESSION_URL = '/sessions/:sessionId/resume',
  COMPLETE_SESSION_URL = '/sessions/:sessionId/complete',
  ABANDON_SESSION_URL = '/sessions/:sessionId/abandon',

  // Analytics =====================================================================================
  ANALYTICS_URL = '/analytics',

  // Blog ==========================================================================================
  BLOG_POSTS_URL = '/blog/posts',
  BLOG_POST_URL = '/blog/posts/:slug',

  // Reading =======================================================================================
  READING_URL = '/reading',
  READING_HEARTBEAT_URL = '/reading/:readingId/heartbeat',
  READING_ENGAGEMENT_URL = '/reading/:readingId/engagement',
  READING_SUMMARY_URL = '/reading/summary',
}
