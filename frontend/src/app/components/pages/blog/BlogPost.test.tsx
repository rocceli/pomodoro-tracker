import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { blogService } from '../../../services/blog/blogService';
import type { PostResponse } from '../../../services/blog/blogTypes';
import { readingService } from '../../../services/reading/readingService';
import type { ReadingResponse } from '../../../services/reading/readingTypes';
import { BlogPost } from './BlogPost';

vi.mock('../../../services/blog/blogService', () => ({
  blogService: { search: vi.fn(), findBySlug: vi.fn() },
}));

vi.mock('../../../services/reading/readingService', () => ({
  readingService: {
    open: vi.fn(),
    heartbeat: vi.fn(),
    confirmEngagement: vi.fn(),
    summary: vi.fn(),
  },
}));

const blog = vi.mocked(blogService);
const reading = vi.mocked(readingService);

const POST: PostResponse = {
  id: 3,
  slug: 'taking-breaks-seriously',
  title: 'Taking breaks seriously',
  summary: 'A short break is not wasted time.',
  body: 'First paragraph.\n\nSecond paragraph.',
  authorName: 'The Pomodoro Tracker team',
  publishedAt: '2026-09-05T08:00:00Z',
  wordCount: 250,
  estimatedReadingMinutes: 2,
  myActiveSeconds: 0,
  myProgress: 'UNREAD',
};

const readingState = (overrides: Partial<ReadingResponse> = {}): ReadingResponse => ({
  id: 7,
  postId: POST.id,
  activeSeconds: 0,
  secondsRequiredToComplete: 34,
  maxScrollPercent: 0,
  completionScrollPercent: 90,
  completed: false,
  timerPaused: false,
  // Long enough that no heartbeat fires during a test unless the test asks for one.
  heartbeatIntervalSeconds: 600,
  engagementChecksPassed: 0,
  engagementChecksMissed: 0,
  ...overrides,
});

const renderPost = () =>
  renderWithProviders(
    <Routes>
      <Route path="/blog/:slug" element={<BlogPost />} />
    </Routes>,
    { route: `/blog/${POST.slug}` },
  );

describe('BlogPost', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    blog.findBySlug.mockResolvedValue(POST);
    reading.heartbeat.mockResolvedValue(readingState());
  });

  it('opens a reading session for the post and shows the time the server has credited', async () => {
    reading.open.mockResolvedValue(readingState({ activeSeconds: 75 }));

    renderPost();

    expect(await screen.findByRole('heading', { name: POST.title })).toBeInTheDocument();
    expect(await screen.findByTestId('reading-clock')).toHaveTextContent('01:15');
    expect(reading.open).toHaveBeenCalledWith(POST.id);
    expect(screen.getByText('Second paragraph.')).toBeInTheDocument();
  });

  /**
   * The rule the whole feature rests on: the browser reports that the post is on screen and how
   * far down it the reader has got, and nothing else. The server measures the time.
   */
  it('sends heartbeats that carry the scroll position and never a duration', async () => {
    reading.open.mockResolvedValue(readingState({ heartbeatIntervalSeconds: 1 }));

    renderPost();

    await waitFor(() => expect(reading.heartbeat).toHaveBeenCalled(), { timeout: 3000 });

    // (readingId, scrollPercent) - jsdom lays nothing out, so the whole post counts as seen.
    expect(reading.heartbeat.mock.calls[0]).toEqual([7, 100]);
  });

  it('asks whether the reader is still there, and answers with the token the server issued', async () => {
    const user = userEvent.setup();

    reading.open.mockResolvedValue(
      readingState({
        activeSeconds: 45,
        engagementCheck: { token: 'check-token', secondsRemaining: 20, timeoutSeconds: 20 },
      }),
    );
    reading.confirmEngagement.mockResolvedValue(
      readingState({ activeSeconds: 47, engagementChecksPassed: 1 }),
    );

    renderPost();

    const prompt = await screen.findByTestId('engagement-prompt');
    expect(prompt).toHaveTextContent('20s');

    await user.click(screen.getByRole('button', { name: "I'm still reading" }));

    await waitFor(() => expect(reading.confirmEngagement).toHaveBeenCalledWith(7, 'check-token'));
    await waitFor(() => expect(screen.queryByTestId('engagement-prompt')).not.toBeInTheDocument());
  });

  it('says the clock has stopped when a check went unanswered, and offers to resume', async () => {
    reading.open.mockResolvedValue(
      readingState({
        activeSeconds: 90,
        timerPaused: true,
        engagementCheck: { token: 'late', secondsRemaining: 0, timeoutSeconds: 20 },
      }),
    );

    renderPost();

    expect(await screen.findByTestId('engagement-prompt')).toHaveTextContent(/paused/i);
    expect(screen.getByRole('button', { name: 'Resume reading' })).toBeInTheDocument();
    expect(screen.getByTestId('reading-clock')).toHaveTextContent('01:30');
  });

  it('shows the post as finished once the server says it has been read', async () => {
    reading.open.mockResolvedValue(readingState({ activeSeconds: 40, completed: true }));

    renderPost();

    expect(await screen.findByTestId('reading-finished')).toHaveTextContent('Finished');
  });
});
