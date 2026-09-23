import { describe, expect, it } from 'vitest';
import { timeHelper } from './timeHelper';

describe('timeHelper', () => {
  describe('formatClock', () => {
    it('pads to mm:ss', () => {
      expect(timeHelper.formatClock(0)).toBe('00:00');
      expect(timeHelper.formatClock(65)).toBe('01:05');
      expect(timeHelper.formatClock(25 * 60)).toBe('25:00');
    });

    it('grows to hh:mm:ss past an hour', () => {
      expect(timeHelper.formatClock(3661)).toBe('1:01:01');
    });

    it('clamps a negative remainder to zero rather than showing -00:01', () => {
      expect(timeHelper.formatClock(-30)).toBe('00:00');
    });
  });

  describe('formatDuration', () => {
    it('uses minutes below an hour and drops a zero minute part', () => {
      expect(timeHelper.formatDuration(0)).toBe('0m');
      expect(timeHelper.formatDuration(1500)).toBe('25m');
      expect(timeHelper.formatDuration(3600)).toBe('1h');
      expect(timeHelper.formatDuration(5400)).toBe('1h 30m');
    });
  });

  describe('formatPercentage', () => {
    it('shows a dash rather than 0% when there is nothing to judge', () => {
      expect(timeHelper.formatPercentage(null)).toBe('—');
      expect(timeHelper.formatPercentage(0)).toBe('0%');
      expect(timeHelper.formatPercentage(0.755)).toBe('76%');
    });
  });

  describe('formatChartDay', () => {
    it('reads an ISO date as a local day, not as midnight UTC', () => {
      // `new Date('2026-09-08')` is midnight UTC, which is 7 September for anybody west of
      // Greenwich - the bug this helper exists to avoid.
      expect(timeHelper.formatChartDay('2026-09-08')).toContain('8');
    });
  });
});
