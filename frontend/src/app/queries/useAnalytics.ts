import { useQuery } from '@tanstack/react-query';
import { analyticsService } from '../services/analytics/analyticsService';
import { queryKeys } from './queryKeys';

export const useAnalytics = (days: number) =>
  useQuery({
    queryKey: queryKeys.analytics(days),
    queryFn: () => analyticsService.summary(days),
    staleTime: 30_000,
  });
