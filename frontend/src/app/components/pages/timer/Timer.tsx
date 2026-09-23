import { useEffect, useRef, useState } from 'react';
import { BellRing, Check, Pause, Play, RotateCcw } from 'lucide-react';
import {
  useAbandonSession,
  useActiveSession,
  useCompleteSession,
  usePauseSession,
  useResumeSession,
  useStartSession,
} from '../../../queries/useSessions';
import type { SessionType } from '../../../services/sessions/sessionTypes';
import { messageOf } from '../../../services/apiError';
import { timeHelper } from '../../../helpers/time/timeHelper';
import { notificationHelper } from '../../../helpers/notification/notificationHelper';
import { cn } from '../../../helpers/styles/cn';
import { Errors } from '../../reusable/Errors';
import { Loading } from '../../reusable/Loading';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card, CardTitle, Footnote } from '../../ui/Card';
import { Progress } from '../../ui/Progress';
import { useCountdown } from './useCountdown';

interface Preset {
  type: SessionType;
  label: string;
  seconds: number;
}

/**
 * 60 seconds is the shortest the API accepts, and it is here so the whole thing can be demonstrated
 * end to end - start, finish, watch it appear in the analytics - inside a minute.
 */
const PRESETS: Preset[] = [
  { type: 'WORK', label: 'Focus 25', seconds: 25 * 60 },
  { type: 'WORK', label: 'Focus 50', seconds: 50 * 60 },
  { type: 'SHORT_BREAK', label: 'Break 5', seconds: 5 * 60 },
  { type: 'LONG_BREAK', label: 'Break 15', seconds: 15 * 60 },
  { type: 'WORK', label: 'Demo 1 min', seconds: 60 },
];

const TYPE_LABELS: Record<SessionType, string> = {
  WORK: 'Focus',
  SHORT_BREAK: 'Short break',
  LONG_BREAK: 'Long break',
};

/** The classic cadence: a long break instead of a short one after every fourth focus session. */
const FOCUS_SESSIONS_PER_LONG_BREAK = 4;

const presetFor = (label: string): Preset => PRESETS.find((preset) => preset.label === label)!;

/**
 * What to offer next, given how many focus sessions have been finished in this sitting.
 *
 * The cadence is a suggestion, not a rule the server enforces, and it is deliberately not
 * persisted: the API records the sessions somebody actually ran, not the ritual they meant to
 * follow. Getting it wrong after a reload costs one click on a different preset.
 */
const nextInCycle = (finishedType: SessionType, focusSessionsDone: number): Preset => {
  if (finishedType !== 'WORK') {
    return presetFor('Focus 25');
  }

  return focusSessionsDone % FOCUS_SESSIONS_PER_LONG_BREAK === 0
    ? presetFor('Break 15')
    : presetFor('Break 5');
};

export const Timer = () => {
  const activeSession = useActiveSession();
  const startSession = useStartSession();
  const pauseSession = usePauseSession();
  const resumeSession = useResumeSession();
  const completeSession = useCompleteSession();
  const abandonSession = useAbandonSession();

  const session = activeSession.data ?? null;
  const { remainingSeconds, elapsedSeconds, pausedSeconds, isPaused, isElapsed, progress } =
    useCountdown(session);

  const [banner, setBanner] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<Preset | null>(null);
  const [focusSessionsDone, setFocusSessionsDone] = useState(0);

  // Fires once per session, when the countdown first reaches zero. Keyed by session id so a
  // re-render, or a second session of the same length, cannot re-announce the previous one.
  const announcedSessionId = useRef<number | null>(null);

  useEffect(() => {
    if (!session || !isElapsed || announcedSessionId.current === session.id) {
      return;
    }

    announcedSessionId.current = session.id;

    const label = TYPE_LABELS[session.type];
    setBanner(`${label} finished. Mark it complete to record it.`);
    notificationHelper.notify('Pomodoro Tracker', `${label} finished.`);
  }, [session, isElapsed]);

  const onStart = async (preset: Preset) => {
    setBanner(null);
    setSuggestion(null);
    announcedSessionId.current = null;
    await notificationHelper.requestPermission();
    startSession.mutate({ type: preset.type, plannedDurationSeconds: preset.seconds });
  };

  const onPause = () => {
    if (session) {
      pauseSession.mutate(session.id);
    }
  };

  const onResume = () => {
    if (session) {
      resumeSession.mutate(session.id);
    }
  };

  const onComplete = () => {
    if (!session) {
      return;
    }

    const finishedType = session.type;
    const done = finishedType === 'WORK' ? focusSessionsDone + 1 : focusSessionsDone;

    completeSession.mutate(session.id, {
      onSuccess: () => {
        setBanner(null);
        setFocusSessionsDone(done);
        setSuggestion(nextInCycle(finishedType, done));
      },
    });
  };

  /**
   * "Reset" in the brief's vocabulary. There is no way to un-start a session: the server already
   * recorded that the interval began, so the honest thing to do is close it as abandoned and let
   * it count against the completion rate.
   */
  const onReset = () => {
    if (session) {
      setBanner(null);
      setSuggestion(null);
      abandonSession.mutate(session.id);
    }
  };

  const busy =
    startSession.isPending ||
    pauseSession.isPending ||
    resumeSession.isPending ||
    completeSession.isPending ||
    abandonSession.isPending;

  const failure =
    startSession.error ??
    pauseSession.error ??
    resumeSession.error ??
    completeSession.error ??
    abandonSession.error ??
    activeSession.error;

  if (activeSession.isLoading) {
    return <Loading />;
  }

  return (
    <Card>
      <CardTitle>Timer</CardTitle>

      {session ? (
        <div
          className="mt-6 flex flex-col items-center gap-4 text-center"
          data-testid="running-timer"
        >
          <span className="flex items-center gap-2 text-sm font-medium tracking-widest text-subtle-foreground uppercase">
            {TYPE_LABELS[session.type]}
            {isPaused ? <Badge className="tracking-wide">Paused</Badge> : null}
          </span>

          <span
            className={cn(
              'font-mono text-[clamp(3.5rem,16vw,5.5rem)] leading-none font-semibold tracking-tight tabular-nums',
              // Dimmed rather than stopped: nothing is moving, and the clock should look like it.
              isPaused && 'text-muted-foreground',
            )}
            data-testid="timer-clock"
            aria-live="off"
          >
            {timeHelper.formatClock(remainingSeconds)}
          </span>

          <Progress value={progress} className="max-w-md" />

          <span className="text-sm text-muted-foreground">
            Started {timeHelper.formatDateTime(session.startedAt)} ·{' '}
            {timeHelper.formatDuration(elapsedSeconds)} focused
            {pausedSeconds > 0 ? ` · ${timeHelper.formatDuration(pausedSeconds)} paused` : ''}
          </span>

          {banner ? (
            <p
              className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm"
              role="status"
            >
              <BellRing className="size-4 shrink-0 text-primary" aria-hidden />
              {banner}
            </p>
          ) : null}

          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {isPaused ? (
              <Button size="lg" onClick={onResume} disabled={busy}>
                <Play aria-hidden />
                Resume
              </Button>
            ) : (
              <Button variant="outline" size="lg" onClick={onPause} disabled={busy}>
                <Pause aria-hidden />
                Pause
              </Button>
            )}

            <Button size="lg" onClick={onComplete} disabled={busy}>
              <Check aria-hidden />
              Complete
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={onReset}
              disabled={busy}
              title="Ends the session now and records it as abandoned."
            >
              <RotateCcw aria-hidden />
              Reset
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-4 text-center">
          {suggestion ? (
            <div
              className="flex w-full flex-col items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-4"
              data-testid="next-up"
              role="status"
            >
              <span className="text-sm text-subtle-foreground">
                Nice work. Next in the cycle: <strong>{TYPE_LABELS[suggestion.type]}</strong>
              </span>
              <Button onClick={() => onStart(suggestion)} disabled={busy}>
                <Play aria-hidden />
                Start {suggestion.label}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nothing running. Pick a session to start.
            </p>
          )}

          <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3">
            {PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                className="h-auto flex-col items-start gap-0.5 px-4 py-3 text-left"
                onClick={() => onStart(preset)}
                disabled={busy}
              >
                <span>{preset.label}</span>
                <small className="text-xs font-normal text-muted-foreground">
                  {timeHelper.formatDuration(preset.seconds)}
                </small>
              </Button>
            ))}
          </div>
        </div>
      )}

      <Errors message={failure ? messageOf(failure) : null} />

      <Footnote>
        The server records when a session starts, pauses and finishes, so a reload, a sleeping
        laptop or a background tab cannot change what gets counted.
      </Footnote>
    </Card>
  );
};
