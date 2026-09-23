import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { analyticsService } from '../../../services/analytics/analyticsService';
import type { AnalyticsResponse } from '../../../services/analytics/analyticsTypes';
import { Analytics } from './Analytics';

vi.mock('../../../services/analytics/analyticsService', () => ({
  analyticsService: {
    summary: vi.fn(),
    browserZoneId: vi.fn(() => 'Africa/Nairobi'),
  },
}));

const mocked = vi.mocked(analyticsService);

const summary = (overrides: Partial<AnalyticsResponse> = {}): AnalyticsResponse => ({
  zoneId: 'Africa/Nairobi',
  todayFocusSeconds: 5400,
  weekFocusSeconds: 9000,
  totalFocusSeconds: 12600,
  currentStreakDays: 3,
  longestStreakDays: 7,
  completedSessions: 6,
  abandonedSessions: 2,
  completionRate: 0.75,
  daily: [
    { date: '2026-09-07', focusSeconds: 3600, completedSessions: 2 },
    { date: '2026-09-08', focusSeconds: 5400, completedSessions: 3 },
  ],
  weekly: [{ weekStart: '2026-09-07', focusSeconds: 9000, completedSessions: 5 }],
  ...overrides,
});

describe('Analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('leads with the headline numbers as stat tiles', async () => {
    mocked.summary.mockResolvedValue(summary());

    renderWithProviders(<Analytics />);

    expect(await screen.findByText('Focused today')).toBeInTheDocument();

    // Scoped to the tiles: the table view below repeats the same durations.
    const tiles = within(screen.getByTestId('stat-row'));
    expect(tiles.getByText('1h 30m')).toBeInTheDocument();
    expect(tiles.getByText('2h 30m')).toBeInTheDocument();
    expect(tiles.getByText('3d')).toBeInTheDocument();
    expect(tiles.getByText('Longest 7d')).toBeInTheDocument();
    expect(tiles.getByText('75%')).toBeInTheDocument();
  });

  it('shows a dash rather than 0% when nothing has finished yet', async () => {
    mocked.summary.mockResolvedValue(
      summary({ completionRate: null, completedSessions: 0, abandonedSessions: 0 }),
    );

    renderWithProviders(<Analytics />);

    expect(await screen.findByText('Focused today')).toBeInTheDocument();
    expect(within(screen.getByTestId('stat-row')).getByText('—')).toBeInTheDocument();
  });

  it('offers the same numbers as a table, for anyone the chart does not serve', async () => {
    mocked.summary.mockResolvedValue(summary());

    renderWithProviders(<Analytics />);

    expect(await screen.findByText(/view the daily numbers as a table/i)).toBeInTheDocument();
    expect(screen.getByText('2026-09-08')).toBeInTheDocument();
  });

  it('asks the API for the range the user picked', async () => {
    mocked.summary.mockResolvedValue(summary());

    renderWithProviders(<Analytics />);

    expect(await screen.findByText('Focused today')).toBeInTheDocument();
    expect(mocked.summary).toHaveBeenCalledWith(14);
  });

  it('names the zone the days were counted in', async () => {
    mocked.summary.mockResolvedValue(summary());

    renderWithProviders(<Analytics />);

    expect(await screen.findByText(/Africa\/Nairobi/)).toBeInTheDocument();
  });
});
