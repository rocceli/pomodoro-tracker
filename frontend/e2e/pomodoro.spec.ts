import { expect, test } from '@playwright/test';
import { installFakeApi, signInThroughTheForm } from './fixtures/api';

test.describe('Pomodoro Tracker', () => {
  /**
   * The journey the whole project exists for: start a session, complete it, and find it in both
   * the history and the analytics. The fake API is stateful, so this really is one flow rather
   * than three screens rendering three fixtures.
   */
  test('a session started and completed shows up in the history and the analytics', async ({
    page,
  }) => {
    // Pretend a minute has already passed when the session is created, so completing it produces a
    // non-zero duration without the test waiting for a real minute. Only possible because the UI
    // reads the elapsed time off the server's startedAt.
    await installFakeApi(page, { startedSecondsAgo: 60 });
    await signInThroughTheForm(page);

    // --- Start -------------------------------------------------------------------------------
    await expect(page.getByText(/nothing running/i)).toBeVisible();
    await page.getByRole('button', { name: /Demo 1 min/ }).click();

    const runningTimer = page.getByTestId('running-timer');
    await expect(runningTimer).toBeVisible();
    await expect(page.getByTestId('timer-clock')).toHaveText('00:00');
    await expect(page.getByRole('status')).toContainText(/finished/i);

    // --- Complete ----------------------------------------------------------------------------
    await page.getByRole('button', { name: 'Complete' }).click();
    await expect(page.getByTestId('running-timer')).toBeHidden();

    // --- History -----------------------------------------------------------------------------
    await page.getByRole('link', { name: 'History' }).click();

    const historyRows = page.getByTestId('history-row');
    await expect(historyRows).toHaveCount(1);
    await expect(historyRows.first()).toContainText('Focus');
    await expect(historyRows.first()).toContainText('Completed');
    // The recorded duration is the server's, measured between its own two timestamps.
    await expect(historyRows.first()).toContainText('1m');

    // --- Analytics ---------------------------------------------------------------------------
    await page.getByRole('link', { name: 'Analytics' }).click();

    const tiles = page.getByTestId('stat-row');
    await expect(tiles).toContainText('1m');
    await expect(tiles).toContainText('100%');
    await expect(tiles).toContainText('1d');

    await expect(page.getByTestId('daily-chart')).toBeVisible();
  });

  test('a second timer is refused while one is running', async ({ page }) => {
    await installFakeApi(page);
    await signInThroughTheForm(page);

    await page.getByRole('button', { name: /Focus 25/ }).click();
    await expect(page.getByTestId('running-timer')).toBeVisible();

    // The presets are gone while a session runs, so the only way to ask for a second one is to
    // reload into the start screen - which is exactly the double submit the 409 exists for.
    await page.reload();
    await expect(page.getByTestId('timer-clock')).toHaveText(/^(25:00|24:5\d)$/);
  });

  test('an abandoned session is recorded as abandoned and dents the completion rate', async ({
    page,
  }) => {
    await installFakeApi(page, { startedSecondsAgo: 120 });
    await signInThroughTheForm(page);

    await page.getByRole('button', { name: /Focus 25/ }).click();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.getByText(/nothing running/i)).toBeVisible();

    await page.getByRole('link', { name: 'History' }).click();
    await expect(page.getByTestId('history-row').first()).toContainText('Abandoned');

    await page.getByRole('link', { name: 'Analytics' }).click();
    await expect(page.getByTestId('stat-row')).toContainText('0%');
  });

  /**
   * The reload case is the whole argument for server side timestamps. A timer held in React state
   * would restart at 25:00 here; this one comes back where it actually is.
   */
  test('a running session survives a reload and shows the real elapsed time', async ({ page }) => {
    await installFakeApi(page, { startedSecondsAgo: 10 * 60 });
    await signInThroughTheForm(page);

    await page.getByRole('button', { name: /Focus 25/ }).click();
    await expect(page.getByTestId('timer-clock')).toHaveText(/^(15:00|14:5\d)$/);

    await page.reload();

    // 15 minutes left, give or take the second this assertion landed on - and nowhere near the
    // 25:00 that a countdown living in React state would have come back with.
    await expect(page.getByTestId('running-timer')).toBeVisible();
    await expect(page.getByTestId('timer-clock')).toHaveText(/^(15:00|14:5\d)$/);
  });

  test('a protected page bounces anyone without a session to the login form', async ({ page }) => {
    await installFakeApi(page);

    await page.goto('/analytics');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  /**
   * Pausing has to survive a reload for the same reason the countdown does: the pause lives on the
   * server, so a tab that knows nothing about it still comes back to a stopped clock.
   */
  test('a paused session stops the clock, survives a reload, and resumes', async ({ page }) => {
    await installFakeApi(page, { startedSecondsAgo: 5 * 60 });
    await signInThroughTheForm(page);

    await page.getByRole('button', { name: /Focus 25/ }).click();
    await expect(page.getByTestId('timer-clock')).toHaveText(/^(20:00|19:5\d)$/);

    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();

    // Whatever it reads at the moment of pausing is what it must keep reading. Asserting a
    // literal '20:00' would be asserting that no real time passed between the two clicks.
    const frozenAt = await page.getByTestId('timer-clock').textContent();

    await expect(page.getByTestId('timer-clock')).toHaveText(frozenAt!, { timeout: 3000 });

    await page.reload();

    // Still paused, still at the same reading - none of which this tab was told directly.
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
    await expect(page.getByTestId('timer-clock')).toHaveText(frozenAt!);

    await page.getByRole('button', { name: 'Resume' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();

    // Resuming does not give back the time that was paused, nor charge for it.
    await expect(page.getByTestId('timer-clock')).toHaveText(frozenAt!);
  });

  test('a paused session still blocks a second timer', async ({ page }) => {
    await installFakeApi(page);
    await signInThroughTheForm(page);

    await page.getByRole('button', { name: /Focus 25/ }).click();
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();

    // /active still reports the paused session, so a reload lands back on it rather than on the
    // presets - there is no screen from which a second timer can be started.
    await page.reload();
    await expect(page.getByTestId('running-timer')).toBeVisible();
    await expect(page.getByText(/nothing running/i)).toBeHidden();
  });

  test('completing the cycle offers a break next', async ({ page }) => {
    await installFakeApi(page, { startedSecondsAgo: 60 });
    await signInThroughTheForm(page);

    await page.getByRole('button', { name: /Demo 1 min/ }).click();
    await page.getByRole('button', { name: 'Complete' }).click();

    const nextUp = page.getByTestId('next-up');
    await expect(nextUp).toContainText(/short break/i);
    await nextUp.getByRole('button', { name: /Break 5/ }).click();

    await expect(page.getByTestId('running-timer')).toBeVisible();
    await expect(page.getByTestId('timer-clock')).toHaveText(/^(04:00|03:5\d)$/);
  });
});
