import { useCallback, useEffect, useRef, useState } from 'react';
import { useInvalidateReading, useReadingMutations } from '../../../queries/useReading';
import { messageOf } from '../../../services/apiError';
import type { ReadingResponse } from '../../../services/reading/readingTypes';

const isPageVisible = () =>
  typeof document === 'undefined' || document.visibilityState === 'visible';

/**
 * Reports a post being read, and derives what to show from the server's answers.
 *
 * The same rule as the timer: the browser is not the clock. It never says how long the reader
 * has been reading - only "this post is still on screen, scrolled this far" - and the server
 * credits the time between two of those itself. So:
 *
 * - while the page is visible, a heartbeat goes out every `heartbeatIntervalSeconds` (a number
 *   the server hands down, like every other rule);
 * - when the tab is hidden, one last heartbeat banks the time up to that moment and the loop
 *   stops; when it is shown again the session is re-opened, which restarts the server's clock
 *   without crediting the time away;
 * - an engagement check arrives inside a heartbeat response, and is answered by handing back its
 *   token. Left unanswered, the server stops crediting at the deadline and says so with
 *   `timerPaused`, at which point the heartbeats stop too - there is nothing for them to earn.
 *
 * The clock on screen is the server's activeSeconds plus the seconds since that answer arrived,
 * never more than one interval - the same derive-don't-count approach as useCountdown, so a
 * throttled tab loses a frame rather than drifting. The next heartbeat snaps it back to the
 * server's number.
 */
export const useReadingTracker = (postId: number | undefined) => {
  const { open, heartbeat, confirmEngagement } = useReadingMutations();
  const { mutateAsync: openReading } = open;
  const { mutateAsync: sendHeartbeat } = heartbeat;
  const { mutateAsync: sendConfirmation, isPending: isConfirming } = confirmEngagement;
  const invalidateReading = useInvalidateReading();

  // Always the server's latest answer. Held in state only so it can be rendered; nothing here
  // ever edits it.
  const [reading, setReading] = useState<ReadingResponse | null>(null);
  const [receivedAt, setReceivedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [isVisible, setIsVisible] = useState(isPageVisible);
  const [error, setError] = useState<string | null>(null);

  const articleRef = useRef<HTMLElement | null>(null);
  const maxScrollPercent = useRef(0);
  const readingId = useRef<number | null>(null);

  const accept = useCallback((response: ReadingResponse) => {
    readingId.current = response.id;
    setReading(response);
    const arrived = Date.now();
    setReceivedAt(arrived);
    setNow(arrived);
    setError(null);
  }, []);

  const fail = useCallback((failure: unknown) => setError(messageOf(failure)), []);

  const reportIn = useCallback(() => {
    if (readingId.current === null) {
      return Promise.resolve();
    }

    return sendHeartbeat({
      readingId: readingId.current,
      scrollPercent: maxScrollPercent.current,
    }).then(accept, fail);
  }, [sendHeartbeat, accept, fail]);

  // Open on arrival, and again every time the tab comes back into view.
  useEffect(() => {
    if (postId === undefined || !isVisible) {
      return;
    }

    let cancelled = false;

    openReading(postId).then(
      (response) => !cancelled && accept(response),
      (failure) => !cancelled && fail(failure),
    );

    return () => {
      cancelled = true;
    };
  }, [postId, isVisible, openReading, accept, fail]);

  useEffect(() => {
    const onVisibilityChange = () => {
      const visible = isPageVisible();

      if (!visible) {
        // Banks the reading up to the moment the tab was hidden.
        void reportIn();
      }

      setIsVisible(visible);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [reportIn]);

  // Leaving the page banks the last few seconds, then refreshes the list and the totals once.
  useEffect(
    () => () => {
      void reportIn().finally(invalidateReading);
    },
    // Deliberately only on unmount: invalidating on every heartbeat would refetch the blog list
    // for nobody every few seconds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const intervalSeconds = reading?.heartbeatIntervalSeconds;
  const timerPaused = reading?.timerPaused ?? false;
  const hasSession = reading !== null;

  useEffect(() => {
    if (!hasSession || !intervalSeconds || !isVisible || timerPaused) {
      return;
    }

    const heartbeatTimer = window.setInterval(() => void reportIn(), intervalSeconds * 1000);
    // Only forces a re-render for the clock and the countdown; every number is derived below.
    const renderTimer = window.setInterval(() => setNow(Date.now()), 1000);

    return () => {
      window.clearInterval(heartbeatTimer);
      window.clearInterval(renderTimer);
    };
  }, [hasSession, intervalSeconds, isVisible, timerPaused, reportIn]);

  // How far down the post the reader has got: the share of the article above the bottom of the
  // viewport. Only the furthest point is kept, because scrolling back up to re-read something
  // does not undo having read to the end.
  useEffect(() => {
    if (!hasSession) {
      return;
    }

    const measure = () => {
      const article = articleRef.current;

      if (!article) {
        return;
      }

      const { top, height } = article.getBoundingClientRect();
      const seen = height <= 0 ? 100 : ((window.innerHeight - top) / height) * 100;

      maxScrollPercent.current = Math.max(
        maxScrollPercent.current,
        Math.round(Math.min(100, Math.max(0, seen))),
      );
    };

    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);

    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [hasSession]);

  const confirm = useCallback(() => {
    const check = reading?.engagementCheck;

    if (!reading || !check) {
      return;
    }

    sendConfirmation({ readingId: reading.id, token: check.token }).then(accept, (failure) => {
      fail(failure);
      // Most likely another tab answered first. The next answer from the server says where
      // things really stand.
      void reportIn();
    });
  }, [reading, sendConfirmation, accept, fail, reportIn]);

  const secondsSinceAnswer = Math.max(0, Math.floor((now - receivedAt) / 1000));
  const check = reading?.engagementCheck ?? null;

  const checkSecondsLeft = check ? Math.max(0, check.secondsRemaining - secondsSinceAnswer) : null;

  // Stopped when the server says so, or when the countdown has visibly run out and the heartbeat
  // that would confirm it has not landed yet.
  const isStopped = timerPaused || checkSecondsLeft === 0;
  const isCounting = hasSession && isVisible && !isStopped;

  const displayedActiveSeconds = reading
    ? reading.activeSeconds +
      (isCounting ? Math.min(secondsSinceAnswer, reading.heartbeatIntervalSeconds) : 0)
    : 0;

  return {
    articleRef,
    reading,
    displayedActiveSeconds,
    checkSecondsLeft,
    isStopped,
    isCounting,
    confirm,
    isConfirming,
    error,
  };
};
