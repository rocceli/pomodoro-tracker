import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { sessionService } from '../../../services/sessions/sessionService';
import type { SessionResponse } from '../../../services/sessions/sessionTypes';
import { Timer } from './Timer';

vi.mock('../../../services/sessions/sessionService', () => ({
  sessionService: {
    start: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    complete: vi.fn(),
    abandon: vi.fn(),
    findActive: vi.fn(),
    findHistory: vi.fn(),
  },
}));

const mocked = vi.mocked(sessionService);

const sessionStartedSecondsAgo = (
  seconds: number,
  plannedDurationSeconds = 1500,
  overrides: Partial<SessionResponse> = {},
): SessionResponse => ({
  id: 1,
  type: 'WORK',
  status: 'ACTIVE',
  plannedDurationSeconds,
  startedAt: new Date(Date.now() - seconds * 1000).toISOString(),
  endedAt: null,
  elapsedSeconds: null,
  accumulatedPausedSeconds: 0,
  ...overrides,
});

describe('Timer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('offers the presets when nothing is running', async () => {
    mocked.findActive.mockResolvedValue(null);

    renderWithProviders(<Timer />);

    expect(await screen.findByText(/nothing running/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Focus 25/ })).toBeInTheDocument();
  });

  it('starts a session without sending a start time - the server sets it', async () => {
    const user = userEvent.setup();
    mocked.findActive.mockResolvedValue(null);
    mocked.start.mockResolvedValue(sessionStartedSecondsAgo(0));

    renderWithProviders(<Timer />);

    await user.click(await screen.findByRole('button', { name: /Focus 25/ }));

    await waitFor(() => expect(mocked.start).toHaveBeenCalledTimes(1));
    expect(mocked.start).toHaveBeenCalledWith({ type: 'WORK', plannedDurationSeconds: 1500 });

    // The request body carries no timestamp of any kind.
    const request = mocked.start.mock.calls[0][0];
    expect(Object.keys(request)).toEqual(['type', 'plannedDurationSeconds']);
  });

  /**
   * The heart of the design. The countdown is derived from the server's startedAt rather than
   * counted down in state, so a session the server says began 10 minutes ago shows 15:00 left on
   * the very first render - no ticking required, and a tab that was asleep catches up instantly.
   */
  it('derives the remaining time from the server timestamp, not from a local count', async () => {
    mocked.findActive.mockResolvedValue(sessionStartedSecondsAgo(10 * 60));

    renderWithProviders(<Timer />);

    expect(await screen.findByTestId('timer-clock')).toHaveTextContent('15:00');
  });

  it('shows a finished session at zero rather than counting into the negative', async () => {
    mocked.findActive.mockResolvedValue(sessionStartedSecondsAgo(40 * 60));

    renderWithProviders(<Timer />);

    expect(await screen.findByTestId('timer-clock')).toHaveTextContent('00:00');
    expect(await screen.findByRole('status')).toHaveTextContent(/finished/i);
  });

  it('completes the running session', async () => {
    const user = userEvent.setup();
    const running = sessionStartedSecondsAgo(60);

    mocked.findActive.mockResolvedValue(running);
    mocked.complete.mockResolvedValue({
      ...running,
      status: 'COMPLETED',
      endedAt: new Date().toISOString(),
      elapsedSeconds: 60,
    });

    renderWithProviders(<Timer />);

    await user.click(await screen.findByRole('button', { name: 'Complete' }));

    await waitFor(() => expect(mocked.complete).toHaveBeenCalledWith(running.id));
  });

  it('shows the server message when a second timer is refused', async () => {
    const user = userEvent.setup();
    mocked.findActive.mockResolvedValue(null);

    // Shaped like the axios error the interceptor lets through, carrying an ApiError body.
    mocked.start.mockRejectedValue(
      Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        response: {
          status: 409,
          data: { status: 409, message: 'A session is already running.' },
        },
      }),
    );

    renderWithProviders(<Timer />);

    await user.click(await screen.findByRole('button', { name: /Focus 25/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A session is already running.');
  });

  /**
   * Pausing is the one place a naive implementation would start trusting the browser's clock. The
   * server records the pause; the UI only reads it back.
   */
  it('pauses the running session through the API rather than stopping a local clock', async () => {
    const user = userEvent.setup();
    const running = sessionStartedSecondsAgo(60);

    mocked.findActive.mockResolvedValue(running);
    mocked.pause.mockResolvedValue({
      ...running,
      status: 'PAUSED',
      pausedAt: new Date().toISOString(),
    });

    renderWithProviders(<Timer />);

    await user.click(await screen.findByRole('button', { name: 'Pause' }));

    await waitFor(() => expect(mocked.pause).toHaveBeenCalledWith(running.id));
  });

  it('freezes the clock at the paused point and offers Resume', async () => {
    // Started 10 minutes ago, paused 4 minutes in. The clock should read 25:00 - 4:00 = 21:00
    // however long ago the pause began.
    const startedAt = new Date(Date.now() - 10 * 60 * 1000);
    const pausedAt = new Date(startedAt.getTime() + 4 * 60 * 1000);

    mocked.findActive.mockResolvedValue({
      ...sessionStartedSecondsAgo(10 * 60),
      status: 'PAUSED',
      startedAt: startedAt.toISOString(),
      pausedAt: pausedAt.toISOString(),
      accumulatedPausedSeconds: 0,
    });

    renderWithProviders(<Timer />);

    expect(await screen.findByTestId('timer-clock')).toHaveTextContent('21:00');
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeInTheDocument();
  });

  it('does not announce a paused session as finished', async () => {
    // Long past its planned end in wall clock terms, but paused - so it has not finished.
    const startedAt = new Date(Date.now() - 60 * 60 * 1000);

    mocked.findActive.mockResolvedValue({
      ...sessionStartedSecondsAgo(0),
      status: 'PAUSED',
      startedAt: startedAt.toISOString(),
      pausedAt: new Date(startedAt.getTime() + 60 * 1000).toISOString(),
      accumulatedPausedSeconds: 0,
    });

    renderWithProviders(<Timer />);

    expect(await screen.findByTestId('timer-clock')).toHaveTextContent('24:00');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('subtracts banked pauses from the elapsed time', async () => {
    // Started 30 minutes ago with 10 of those minutes already banked as paused, so 20 minutes of
    // a 25 minute session have actually been focused and 5 remain.
    mocked.findActive.mockResolvedValue(
      sessionStartedSecondsAgo(30 * 60, 1500, { accumulatedPausedSeconds: 600 }),
    );

    renderWithProviders(<Timer />);

    expect(await screen.findByTestId('timer-clock')).toHaveTextContent('05:00');
  });

  it('resumes a paused session', async () => {
    const user = userEvent.setup();
    const paused = {
      ...sessionStartedSecondsAgo(60),
      status: 'PAUSED' as const,
      pausedAt: new Date().toISOString(),
    };

    mocked.findActive.mockResolvedValue(paused);
    mocked.resume.mockResolvedValue({ ...paused, status: 'ACTIVE', pausedAt: null });

    renderWithProviders(<Timer />);

    await user.click(await screen.findByRole('button', { name: 'Resume' }));

    await waitFor(() => expect(mocked.resume).toHaveBeenCalledWith(paused.id));
  });

  it('reset abandons the session - there is no way to un-start one', async () => {
    const user = userEvent.setup();
    const running = sessionStartedSecondsAgo(60);

    mocked.findActive.mockResolvedValue(running);
    mocked.abandon.mockResolvedValue({
      ...running,
      status: 'ABANDONED',
      endedAt: new Date().toISOString(),
      elapsedSeconds: 60,
    });

    renderWithProviders(<Timer />);

    await user.click(await screen.findByRole('button', { name: 'Reset' }));

    await waitFor(() => expect(mocked.abandon).toHaveBeenCalledWith(running.id));
  });

  it('suggests a break after a focus session, and focus again after a break', async () => {
    const user = userEvent.setup();
    const running = sessionStartedSecondsAgo(60);

    // The first fetch finds the session running; the refetch that the mutation triggers finds
    // nothing running, which is what puts the idle screen - and the suggestion - on show.
    mocked.findActive.mockResolvedValueOnce(running).mockResolvedValue(null);
    mocked.complete.mockResolvedValue({
      ...running,
      status: 'COMPLETED',
      endedAt: new Date().toISOString(),
      elapsedSeconds: 60,
    });

    renderWithProviders(<Timer />);

    await user.click(await screen.findByRole('button', { name: 'Complete' }));

    const nextUp = await screen.findByTestId('next-up');
    expect(nextUp).toHaveTextContent(/short break/i);
    expect(within(nextUp).getByRole('button', { name: /Break 5/ })).toBeInTheDocument();
  });
});
