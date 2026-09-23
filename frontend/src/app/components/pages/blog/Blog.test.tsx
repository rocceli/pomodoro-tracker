import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { blogService } from '../../../services/blog/blogService';
import type { PostResponse } from '../../../services/blog/blogTypes';
import { readingService } from '../../../services/reading/readingService';
import type { ReadingSummaryResponse } from '../../../services/reading/readingTypes';
import { Blog } from './Blog';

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

const post = (overrides: Partial<PostResponse>): PostResponse => ({
  id: 1,
  slug: 'a-post',
  title: 'A post',
  summary: 'What it is about.',
  authorName: 'The Pomodoro Tracker team',
  publishedAt: '2026-09-01T08:00:00Z',
  wordCount: 300,
  estimatedReadingMinutes: 2,
  myActiveSeconds: 0,
  myProgress: 'UNREAD',
  ...overrides,
});

const SUMMARY: ReadingSummaryResponse = {
  postsStarted: 2,
  postsFinished: 1,
  totalActiveSeconds: 200,
  engagementChecksPassed: 3,
  engagementChecksMissed: 1,
  engagementRate: 0.75,
  recent: [
    {
      postId: 2,
      slug: 'taking-breaks-seriously',
      title: 'Taking breaks seriously',
      activeSeconds: 125,
      completed: true,
      lastReadAt: '2026-09-10T08:00:00Z',
    },
  ],
  mostRead: [
    {
      postId: 2,
      slug: 'taking-breaks-seriously',
      title: 'Taking breaks seriously',
      readers: 4,
      finishedReaders: 3,
      totalActiveSeconds: 400,
      medianActiveSeconds: 95,
    },
  ],
};

describe('Blog', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    blog.search.mockResolvedValue({
      content: [
        post({ id: 1, slug: 'one', title: 'Why the server owns the clock' }),
        post({
          id: 2,
          slug: 'taking-breaks-seriously',
          title: 'Taking breaks seriously',
          myActiveSeconds: 125,
          myProgress: 'FINISHED',
        }),
      ],
      page: 0,
      size: 10,
      totalElements: 2,
      totalPages: 1,
      last: true,
    });

    reading.summary.mockResolvedValue(SUMMARY);
  });

  it('lists the posts with where the reader stands on each', async () => {
    renderWithProviders(<Blog />);

    const cards = await screen.findAllByTestId('post-card');
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent('Unread');
    expect(cards[1]).toHaveTextContent('Finished');
    expect(cards[1]).toHaveTextContent('you have spent 2m 5s');
  });

  it('leads with the reading totals', async () => {
    renderWithProviders(<Blog />);

    const stats = within(await screen.findByTestId('reading-stats'));
    expect(stats.getByText('3m 20s')).toBeInTheDocument();
    expect(stats.getByText('2 started')).toBeInTheDocument();
    expect(stats.getByText('75%')).toBeInTheDocument();
  });

  it('ranks posts by median reading time across everybody', async () => {
    renderWithProviders(<Blog />);

    const table = within(await screen.findByTestId('most-read'));
    expect(table.getByText('Taking breaks seriously')).toBeInTheDocument();
    expect(table.getByText('1m 35s')).toBeInTheDocument();
  });

  it('asks the API for the progress filter the reader picked, from the first page', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Blog />);

    await screen.findAllByTestId('post-card');
    await user.click(screen.getByRole('button', { name: 'Finished' }));

    await waitFor(() =>
      expect(blog.search).toHaveBeenLastCalledWith(
        expect.objectContaining({ progress: 'FINISHED', page: 0 }),
      ),
    );
  });

  it('searches by keyword when the form is submitted', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Blog />);

    await screen.findAllByTestId('post-card');
    await user.type(screen.getByLabelText('Search posts'), 'breaks');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() =>
      expect(blog.search).toHaveBeenLastCalledWith(
        expect.objectContaining({ keyword: 'breaks', page: 0 }),
      ),
    );
  });

  it('turns a reading time filter into maxReadingMinutes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Blog />);

    await screen.findAllByTestId('post-card');
    await user.click(screen.getByRole('button', { name: 'Up to 2 min' }));

    await waitFor(() =>
      expect(blog.search).toHaveBeenLastCalledWith(
        expect.objectContaining({ maxReadingMinutes: 2 }),
      ),
    );
  });
});
