import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAnalytics } from '../../../queries/useAnalytics';
import { messageOf } from '../../../services/apiError';
import { timeHelper } from '../../../helpers/time/timeHelper';
import { Errors } from '../../reusable/Errors';
import { Loading } from '../../reusable/Loading';
import { StatTile } from '../../reusable/StatTile';
import { Button } from '../../ui/Button';
import { Card, CardTitle, Footnote, SectionTitle } from '../../ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/Table';
import { FocusTooltip } from './FocusTooltip';

const RANGES = [
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' },
  { days: 30, label: '30 days' },
];

/**
 * Minutes, not seconds, on the axis: an axis reading 5400 tells nobody anything, and the tooltip
 * still gives the exact duration in words.
 */
const toMinutes = (seconds: number) => Math.round((seconds / 60) * 10) / 10;

export const Analytics = () => {
  const [days, setDays] = useState(14);
  const analytics = useAnalytics(days);

  if (analytics.isLoading) {
    return <Loading />;
  }

  if (analytics.isError) {
    return (
      <Card>
        <CardTitle>Analytics</CardTitle>
        <Errors message={messageOf(analytics.error)} />
      </Card>
    );
  }

  const summary = analytics.data!;

  const dailyData = summary.daily.map((day) => ({
    ...day,
    label: timeHelper.formatChartDay(day.date),
    minutes: toMinutes(day.focusSeconds),
  }));

  const weeklyData = summary.weekly.map((week) => ({
    ...week,
    label: timeHelper.formatChartDay(week.weekStart),
    minutes: toMinutes(week.focusSeconds),
  }));

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <CardTitle>Analytics</CardTitle>

        {/* Filters in one row above the charts. */}
        <div className="flex gap-1.5" role="group" aria-label="Date range">
          {RANGES.map((range) => (
            <Button
              key={range.days}
              variant="chip"
              size="sm"
              aria-pressed={days === range.days}
              onClick={() => setDays(range.days)}
            >
              {range.label}
            </Button>
          ))}
        </div>
      </div>

      <div
        className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3"
        data-testid="stat-row"
      >
        <StatTile
          label="Focused today"
          value={timeHelper.formatDuration(summary.todayFocusSeconds)}
        />
        <StatTile label="This week" value={timeHelper.formatDuration(summary.weekFocusSeconds)} />
        <StatTile
          label="Current streak"
          value={`${summary.currentStreakDays}d`}
          hint={`Longest ${summary.longestStreakDays}d`}
        />
        <StatTile
          label="Completion rate"
          value={timeHelper.formatPercentage(summary.completionRate)}
          hint={`${summary.completedSessions} done · ${summary.abandonedSessions} abandoned`}
        />
      </div>

      <SectionTitle>Focus time per day</SectionTitle>
      <div data-testid="daily-chart">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={dailyData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            {/* Horizontal only: vertical rules add nothing over a categorical axis. */}
            <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="2 4" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: 'var(--grid)' }}
              tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
              interval="preserveStartEnd"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
              width={44}
              unit="m"
            />
            <Tooltip content={<FocusTooltip />} cursor={{ fill: 'var(--hover)' }} />
            {/* One series, so no legend: the heading names it. */}
            <Bar dataKey="minutes" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <SectionTitle>Focus time per week</SectionTitle>
      <div data-testid="weekly-chart">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={weeklyData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="2 4" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: 'var(--grid)' }}
              tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
              width={44}
              unit="m"
            />
            <Tooltip content={<FocusTooltip />} cursor={{ fill: 'var(--hover)' }} />
            <Bar dataKey="minutes" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/*
        The same numbers as text. A bar chart is unusable with a screen reader and hard work in
        print, and this costs one element.
      */}
      <details className="mt-6">
        <summary className="cursor-pointer text-sm text-subtle-foreground select-none hover:text-foreground">
          View the daily numbers as a table
        </summary>

        <Table className="mt-3">
          <TableHeader>
            <tr>
              <TableHead scope="col">Day</TableHead>
              <TableHead scope="col">Focus time</TableHead>
              <TableHead scope="col">Sessions</TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {summary.daily.map((day) => (
              <TableRow key={day.date}>
                <TableCell>{day.date}</TableCell>
                <TableCell>{timeHelper.formatDuration(day.focusSeconds)}</TableCell>
                <TableCell>{day.completedSessions}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>

      <Footnote>
        Days are counted in your own time zone ({summary.zoneId}), so a session finished after
        midnight belongs to the day you were awake for.
      </Footnote>
    </Card>
  );
};
