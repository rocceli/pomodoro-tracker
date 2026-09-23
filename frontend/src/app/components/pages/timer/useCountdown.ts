import { useEffect, useState } from 'react';
import type { SessionResponse } from '../../../services/sessions/sessionTypes';

/**
 * How much of a session is left, derived from the server's timestamps.
 *
 * This is the frontend half of the project's central decision. The countdown is not a number that
 * ticks down in React state - state like that drifts, because a background tab has its timers
 * throttled to once a minute and a sleeping laptop does not fire them at all. Instead the interval
 * only forces a re-render, and the value is recomputed each time from
 *
 *     elapsed   = ( now - startedAt ) - accumulatedPausedSeconds - ( the pause open right now )
 *     remaining = plannedDurationSeconds - elapsed
 *
 * so however long the tab was asleep, the first render after it wakes shows the right number.
 *
 * A paused session is the same formula rather than a special case: the open pause grows at exactly
 * the rate `now - startedAt` does, so the two cancel and the clock stands still on its own. That
 * also means a session paused in one tab freezes in every tab, without anything being broadcast.
 */
export const useCountdown = (session: SessionResponse | null) => {
  const [now, setNow] = useState(() => Date.now());

  const isPaused = session?.status === 'PAUSED';

  useEffect(() => {
    // Nothing on screen changes while a session is paused, so there is no reason to re-render four
    // times a second. The visibility listener still runs, to catch a pause that ended elsewhere.
    if (!session || isPaused) {
      return;
    }

    // Recomputed on every tick from the timestamps, so a missed tick loses a frame, not a second.
    const interval = window.setInterval(() => setNow(Date.now()), 250);

    // A tab that was in the background gets its numbers back the moment it is looked at again,
    // without waiting up to a quarter of a second for the next tick.
    const onVisibilityChange = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [session, isPaused]);

  if (!session) {
    return {
      elapsedSeconds: 0,
      remainingSeconds: 0,
      pausedSeconds: 0,
      isPaused: false,
      isElapsed: false,
      progress: 0,
    };
  }

  const startedAt = new Date(session.startedAt).getTime();

  // The pause that is still open, if there is one. Measured against the same `now` as everything
  // else so the subtraction below is consistent within a single render.
  const openPauseSeconds = session.pausedAt
    ? Math.max(0, Math.floor((now - new Date(session.pausedAt).getTime()) / 1000))
    : 0;

  const pausedSeconds = (session.accumulatedPausedSeconds ?? 0) + openPauseSeconds;

  const elapsedSeconds = Math.max(0, Math.floor((now - startedAt) / 1000) - pausedSeconds);
  const remainingSeconds = Math.max(0, session.plannedDurationSeconds - elapsedSeconds);

  return {
    elapsedSeconds,
    remainingSeconds,
    pausedSeconds,
    isPaused,
    // A paused session is never "finished": the user stopped the clock on purpose, and announcing
    // the end of an interval they deliberately suspended would be wrong.
    isElapsed: !isPaused && remainingSeconds === 0,
    progress: Math.min(1, elapsedSeconds / session.plannedDurationSeconds),
  };
};
