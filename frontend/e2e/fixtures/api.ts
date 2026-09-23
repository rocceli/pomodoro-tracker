import type { Page, Route } from '@playwright/test';
import { createFakeBlog } from './blogApi';

/**
 * A small stateful fake of the Pomodoro API, installed with page.route.
 *
 * Stateful rather than a set of canned responses, because the flow being tested is a *sequence*:
 * start a session, complete it, and see the same session turn up in the history and in the
 * analytics. Canned responses would assert that three screens can render three fixtures; this
 * asserts that they agree with each other.
 *
 * It mirrors the one rule that matters most: the fake sets startedAt and endedAt itself, exactly
 * as the server does, and ignores anything the client might have sent.
 */

/** Mirrors VITE_API_VERSION in .env.dev. */
export const API = '/api/v1';

/** Mirrors VITE_JWT_TOKEN_KEY in .env.dev. */
export const JWT_TOKEN_KEY = 'pomodoro.jwt';

type SessionType = 'WORK' | 'SHORT_BREAK' | 'LONG_BREAK';
type SessionStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ABANDONED';

interface FakeSession {
  id: number;
  type: SessionType;
  status: SessionStatus;
  plannedDurationSeconds: number;
  startedAt: string;
  endedAt: string | null;
  elapsedSeconds: number | null;
  accumulatedPausedSeconds: number;
  pausedAt: string | null;
}

export interface FakeApiOptions {
  /**
   * Seconds to pretend have already passed when a session is started. Lets a spec put a session at
   * any point in its life without waiting for real time to go by - which is only possible at all
   * because the UI derives the countdown from startedAt.
   */
  startedSecondsAgo?: number;
}

const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({
    status,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

function base64Url(value: object) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

/**
 * A token the frontend will accept. Nothing verifies the signature in the browser - the app only
 * decodes the payload to decide what to render - so an unsigned token exercises AuthProvider and
 * ProtectedRoute perfectly well.
 */
export function fakeJwt({ expiresInSeconds = 3600 } = {}) {
  const issuedAt = Math.floor(Date.now() / 1000);

  return [
    base64Url({ alg: 'HS256', typ: 'JWT' }),
    base64Url({
      sub: 'demo@pomodoro.test',
      userId: 1,
      displayName: 'Demo',
      iat: issuedAt,
      exp: issuedAt + expiresInSeconds,
    }),
    'not-a-real-signature',
  ].join('.');
}

/** How long the pause currently open has lasted, in whole seconds. */
function bankOpenPause(session: FakeSession): number {
  if (!session.pausedAt) {
    return 0;
  }

  return Math.max(0, Math.floor((Date.now() - new Date(session.pausedAt).getTime()) / 1000));
}

export async function installFakeApi(page: Page, options: FakeApiOptions = {}) {
  const { startedSecondsAgo = 0 } = options;

  const sessions: FakeSession[] = [];
  let nextId = 1;
  const blog = createFakeBlog();

  const authResponse = () => ({
    token: fakeJwt(),
    expiresInSeconds: 3600,
    userId: 1,
    email: 'demo@pomodoro.test',
    displayName: 'Demo',
  });

  // Running or paused: a paused session is still the one being held, exactly as the API has it.
  const heldSession = () =>
    sessions.find((session) => session.status === 'ACTIVE' || session.status === 'PAUSED') ?? null;

  const analytics = () => {
    const completedWork = sessions.filter(
      (session) => session.type === 'WORK' && session.status === 'COMPLETED',
    );
    const abandonedWork = sessions.filter(
      (session) => session.type === 'WORK' && session.status === 'ABANDONED',
    );

    const focusSeconds = completedWork.reduce(
      (total, session) => total + (session.elapsedSeconds ?? 0),
      0,
    );

    const finished = completedWork.length + abandonedWork.length;
    const today = new Date().toISOString().slice(0, 10);

    return {
      zoneId: 'UTC',
      todayFocusSeconds: focusSeconds,
      weekFocusSeconds: focusSeconds,
      totalFocusSeconds: focusSeconds,
      currentStreakDays: completedWork.length > 0 ? 1 : 0,
      longestStreakDays: completedWork.length > 0 ? 1 : 0,
      completedSessions: completedWork.length,
      abandonedSessions: abandonedWork.length,
      completionRate: finished === 0 ? null : completedWork.length / finished,
      daily: [{ date: today, focusSeconds, completedSessions: completedWork.length }],
      weekly: [{ weekStart: today, focusSeconds, completedSessions: completedWork.length }],
    };
  };

  await page.route(`**${API}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(API, '');
    const method = request.method();

    if (method === 'POST' && (path === '/auth/login' || path === '/auth/register')) {
      return json(route, path === '/auth/register' ? 201 : 200, authResponse());
    }

    if (method === 'POST' && path === '/sessions') {
      const held = heldSession();

      if (held) {
        return json(route, 409, {
          status: 409,
          message:
            held.status === 'PAUSED'
              ? 'A session is paused. Resume, complete or abandon it first.'
              : 'A session is already running. Complete or abandon it first.',
        });
      }

      const body = request.postDataJSON() as {
        type: SessionType;
        plannedDurationSeconds: number;
      };

      // The fake sets the timestamp, whatever the client sent - just like the real API.
      const session: FakeSession = {
        id: nextId++,
        type: body.type,
        status: 'ACTIVE',
        plannedDurationSeconds: body.plannedDurationSeconds,
        startedAt: new Date(Date.now() - startedSecondsAgo * 1000).toISOString(),
        endedAt: null,
        elapsedSeconds: null,
        accumulatedPausedSeconds: 0,
        pausedAt: null,
      };

      sessions.unshift(session);
      return json(route, 201, session);
    }

    // Pausing and resuming, with the same bookkeeping the server does: the fake decides when the
    // pause began and how long it lasted, and the browser is never asked.
    const pauseMatch = path.match(/^\/sessions\/(\d+)\/(pause|resume)$/);

    if (method === 'POST' && pauseMatch) {
      const session = sessions.find((candidate) => candidate.id === Number(pauseMatch[1]));

      if (!session) {
        return json(route, 404, { status: 404, message: 'No session with that id.' });
      }

      if (session.status === 'COMPLETED' || session.status === 'ABANDONED') {
        return json(route, 409, {
          status: 409,
          message: `That session has already been ${session.status.toLowerCase()}.`,
        });
      }

      if (pauseMatch[2] === 'pause') {
        if (session.status === 'PAUSED') {
          return json(route, 409, { status: 409, message: 'That session is already paused.' });
        }

        session.status = 'PAUSED';
        session.pausedAt = new Date().toISOString();

        return json(route, 200, session);
      }

      if (session.status !== 'PAUSED') {
        return json(route, 409, { status: 409, message: 'That session is already running.' });
      }

      session.accumulatedPausedSeconds += bankOpenPause(session);
      session.pausedAt = null;
      session.status = 'ACTIVE';

      return json(route, 200, session);
    }

    const finishMatch = path.match(/^\/sessions\/(\d+)\/(complete|abandon)$/);

    if (method === 'POST' && finishMatch) {
      const session = sessions.find((candidate) => candidate.id === Number(finishMatch[1]));

      if (!session) {
        return json(route, 404, { status: 404, message: 'No session with that id.' });
      }

      if (session.status === 'COMPLETED' || session.status === 'ABANDONED') {
        return json(route, 409, { status: 409, message: 'That session has already finished.' });
      }

      // Finishing straight from a pause banks that pause first, so paused time is never counted
      // as focus.
      session.accumulatedPausedSeconds += bankOpenPause(session);
      session.pausedAt = null;

      const endedAt = new Date();
      session.status = finishMatch[2] === 'complete' ? 'COMPLETED' : 'ABANDONED';
      session.endedAt = endedAt.toISOString();
      session.elapsedSeconds = Math.max(
        0,
        Math.floor((endedAt.getTime() - new Date(session.startedAt).getTime()) / 1000) -
          session.accumulatedPausedSeconds,
      );

      return json(route, 200, session);
    }

    if (method === 'GET' && path === '/sessions/active') {
      const session = heldSession();
      return session ? json(route, 200, session) : route.fulfill({ status: 204, body: '' });
    }

    if (method === 'GET' && path === '/sessions') {
      return json(route, 200, {
        content: sessions,
        page: 0,
        size: 20,
        totalElements: sessions.length,
        totalPages: 1,
        last: true,
      });
    }

    const blogResponse = blog.handle(route, method, path, url);

    if (blogResponse) {
      return blogResponse;
    }

    if (method === 'GET' && path === '/analytics') {
      return json(route, 200, analytics());
    }

    return json(route, 404, { status: 404, message: `Unstubbed: ${method} ${path}` });
  });
}

/**
 * Signs in the way a user does - through the form.
 *
 * Worth doing rather than seeding localStorage whenever the test then navigates: it exercises the
 * real login path, and it leaves the app on the timer with the router already in charge.
 */
export async function signInThroughTheForm(page: Page) {
  await page.goto('/login');
  await page.locator('#email').fill('demo@pomodoro.test');
  await page.locator('#password').fill('a-valid-test-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/timer');
}
