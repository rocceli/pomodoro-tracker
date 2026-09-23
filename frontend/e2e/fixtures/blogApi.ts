import type { Route } from '@playwright/test';

/**
 * The blog and reading half of the fake API, installed by installFakeApi.
 *
 * Stateful for the same reason the session fake is: the journey is a sequence - open a post, read
 * it, answer a check, see it finished in the list - and the screens have to agree with each other.
 * It mirrors the real rules at a smaller scale: the fake credits the wall clock time between
 * heartbeats itself, capped per gap, ignores anything the page might claim, issues a check after a
 * second of reading and counts a post read after two seconds and a scroll to the end.
 */

const HEARTBEAT_INTERVAL_SECONDS = 1;
const MAXIMUM_CREDIT_MILLIS = 2_000;
const SECONDS_REQUIRED_TO_COMPLETE = 2;
const COMPLETION_SCROLL_PERCENT = 90;
const ENGAGEMENT_CHECK_AFTER_MILLIS = 1_000;
const ENGAGEMENT_CHECK_TIMEOUT_SECONDS = 30;

interface FakePost {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
  authorName: string;
  publishedAt: string;
  wordCount: number;
  estimatedReadingMinutes: number;
}

interface FakeReading {
  id: number;
  postId: number;
  activeMillis: number;
  maxScrollPercent: number;
  completed: boolean;
  lastHeartbeatAt: number;
  millisSinceCheck: number;
  checkToken: string | null;
  checkIssuedAt: number | null;
  checksPassed: number;
}

const POSTS: FakePost[] = [
  {
    id: 1,
    slug: 'a-short-post',
    title: 'A short post',
    summary: 'Short enough to finish in a test.',
    body: 'Reading time is measured by the server.\n\nThis post fits on one screen.',
    authorName: 'The Pomodoro Tracker team',
    publishedAt: '2026-09-08T08:00:00Z',
    wordCount: 14,
    estimatedReadingMinutes: 1,
  },
];

const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({
    status,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

export function createFakeBlog() {
  const readings = new Map<number, FakeReading>();
  let nextToken = 1;

  const progressOf = (reading: FakeReading | undefined) => {
    if (!reading || reading.activeMillis === 0) {
      return 'UNREAD';
    }

    return reading.completed ? 'FINISHED' : 'IN_PROGRESS';
  };

  const describePost = (post: FakePost, withBody: boolean) => {
    const reading = readings.get(post.id);

    return {
      ...post,
      body: withBody ? post.body : undefined,
      myActiveSeconds: Math.floor((reading?.activeMillis ?? 0) / 1000),
      myProgress: progressOf(reading),
    };
  };

  const describeReading = (reading: FakeReading) => ({
    id: reading.id,
    postId: reading.postId,
    activeSeconds: Math.floor(reading.activeMillis / 1000),
    secondsRequiredToComplete: SECONDS_REQUIRED_TO_COMPLETE,
    maxScrollPercent: reading.maxScrollPercent,
    completionScrollPercent: COMPLETION_SCROLL_PERCENT,
    completed: reading.completed,
    timerPaused: false,
    heartbeatIntervalSeconds: HEARTBEAT_INTERVAL_SECONDS,
    engagementCheck: reading.checkToken
      ? {
          token: reading.checkToken,
          secondsRemaining: Math.max(
            0,
            ENGAGEMENT_CHECK_TIMEOUT_SECONDS -
              Math.floor((Date.now() - (reading.checkIssuedAt ?? 0)) / 1000),
          ),
          timeoutSeconds: ENGAGEMENT_CHECK_TIMEOUT_SECONDS,
        }
      : undefined,
    engagementChecksPassed: reading.checksPassed,
    engagementChecksMissed: 0,
  });

  /** The server's side of a heartbeat: time is measured here, never taken from the page. */
  const credit = (reading: FakeReading) => {
    const now = Date.now();
    const millis = Math.min(Math.max(0, now - reading.lastHeartbeatAt), MAXIMUM_CREDIT_MILLIS);

    reading.activeMillis += millis;
    reading.millisSinceCheck += millis;
    reading.lastHeartbeatAt = now;
  };

  const summary = () => {
    const started = [...readings.values()].filter((reading) => reading.activeMillis > 0);

    return {
      postsStarted: started.length,
      postsFinished: started.filter((reading) => reading.completed).length,
      totalActiveSeconds: Math.floor(
        started.reduce((total, reading) => total + reading.activeMillis, 0) / 1000,
      ),
      engagementChecksPassed: started.reduce((total, reading) => total + reading.checksPassed, 0),
      engagementChecksMissed: 0,
      recent: [],
      mostRead: [],
    };
  };

  /** Answers a blog or reading request, or returns null for anything else. */
  const handle = (route: Route, method: string, path: string, url: URL): Promise<void> | null => {
    const request = route.request();

    if (method === 'GET' && path === '/blog/posts') {
      const progress = url.searchParams.get('progress');
      const content = POSTS.map((post) => describePost(post, false)).filter(
        (post) => !progress || post.myProgress === progress,
      );

      return json(route, 200, {
        content,
        page: 0,
        size: 10,
        totalElements: content.length,
        totalPages: 1,
        last: true,
      });
    }

    const postMatch = path.match(/^\/blog\/posts\/([^/]+)$/);

    if (method === 'GET' && postMatch) {
      const post = POSTS.find((candidate) => candidate.slug === postMatch[1]);
      return post
        ? json(route, 200, describePost(post, true))
        : json(route, 404, { status: 404, message: 'No post at that address.' });
    }

    if (method === 'GET' && path === '/reading/summary') {
      return json(route, 200, summary());
    }

    if (method === 'POST' && path === '/reading') {
      const { postId } = request.postDataJSON() as { postId: number };
      const reading = readings.get(postId) ?? {
        id: postId,
        postId,
        activeMillis: 0,
        maxScrollPercent: 0,
        completed: false,
        lastHeartbeatAt: Date.now(),
        millisSinceCheck: 0,
        checkToken: null,
        checkIssuedAt: null,
        checksPassed: 0,
      };

      // Resuming: the time since the last visit is never credited.
      reading.lastHeartbeatAt = Date.now();
      readings.set(postId, reading);

      return json(route, 200, describeReading(reading));
    }

    const readingMatch = path.match(/^\/reading\/(\d+)\/(heartbeat|engagement)$/);

    if (method === 'POST' && readingMatch) {
      const reading = readings.get(Number(readingMatch[1]));

      if (!reading) {
        return json(route, 404, { status: 404, message: 'No reading session with that id.' });
      }

      if (readingMatch[2] === 'engagement') {
        const { token } = request.postDataJSON() as { token: string };

        if (token !== reading.checkToken) {
          return json(route, 409, { status: 409, message: 'That check has already been answered.' });
        }

        credit(reading);
        reading.checksPassed += 1;
        reading.checkToken = null;
        reading.checkIssuedAt = null;
        reading.millisSinceCheck = 0;

        return json(route, 200, describeReading(reading));
      }

      const { scrollPercent } = request.postDataJSON() as { scrollPercent: number };

      credit(reading);
      reading.maxScrollPercent = Math.max(reading.maxScrollPercent, scrollPercent);

      if (
        reading.activeMillis >= SECONDS_REQUIRED_TO_COMPLETE * 1000 &&
        reading.maxScrollPercent >= COMPLETION_SCROLL_PERCENT
      ) {
        reading.completed = true;
      }

      if (!reading.checkToken && reading.millisSinceCheck >= ENGAGEMENT_CHECK_AFTER_MILLIS) {
        reading.checkToken = `check-${nextToken++}`;
        reading.checkIssuedAt = Date.now();
      }

      return json(route, 200, describeReading(reading));
    }

    return null;
  };

  return { handle };
}
