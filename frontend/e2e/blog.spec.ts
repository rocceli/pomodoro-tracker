import { expect, test } from '@playwright/test';
import { installFakeApi, signInThroughTheForm } from './fixtures/api';

test.describe('Blog', () => {
  /**
   * The reading journey end to end: the page reports in while the post is on screen, the fake
   * server credits the time and asks whether anyone is there, the check is answered, the post
   * counts as read - and the list agrees when the reader goes back to it.
   */
  test('reading a post is timed by the server, checked for a reader, and marked finished', async ({
    page,
  }) => {
    await installFakeApi(page);
    await signInThroughTheForm(page);

    await page.getByRole('link', { name: 'Blog', exact: true }).click();

    const card = page.getByTestId('post-card');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Unread');

    await card.getByRole('link', { name: 'A short post' }).click();
    await expect(page.getByTestId('reading-bar')).toBeVisible();

    // Issued by the server after a second of reading - the page only ever displays it.
    const prompt = page.getByTestId('engagement-prompt');
    await expect(prompt).toBeVisible();
    await prompt.getByRole('button', { name: "I'm still reading" }).click();
    await expect(prompt).toBeHidden();

    await expect(page.getByTestId('reading-finished')).toBeVisible();
    await expect(page.getByTestId('reading-clock')).not.toHaveText('00:00');

    await page.getByRole('link', { name: /All posts/ }).click();

    await expect(page.getByTestId('post-card')).toContainText('Finished');
    await expect(page.getByTestId('reading-stats')).toContainText('1 started');
  });
});
