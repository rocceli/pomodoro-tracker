import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { readingService } from '../services/reading/readingService';
import type { ReadingResponse } from '../services/reading/readingTypes';
import { queryKeys } from './queryKeys';

export const useReadingSummary = () =>
  useQuery({
    queryKey: queryKeys.readingSummary,
    queryFn: readingService.summary,
    staleTime: 30_000,
  });

/**
 * The three calls a page makes while a post is being read.
 *
 * None of them invalidates anything on success: a heartbeat every few seconds would otherwise
 * refetch the blog list and the summary every few seconds for nobody. The reader page invalidates
 * both trees once, when it is left - see useReadingTracker.
 */
export const useReadingMutations = () => {
  const open = useMutation<ReadingResponse, Error, number>({
    mutationFn: (postId) => readingService.open(postId),
  });

  const heartbeat = useMutation<
    ReadingResponse,
    Error,
    { readingId: number; scrollPercent: number }
  >({
    mutationFn: ({ readingId, scrollPercent }) =>
      readingService.heartbeat(readingId, scrollPercent),
  });

  const confirmEngagement = useMutation<
    ReadingResponse,
    Error,
    { readingId: number; token: string }
  >({
    mutationFn: ({ readingId, token }) => readingService.confirmEngagement(readingId, token),
  });

  return { open, heartbeat, confirmEngagement };
};

/** Everything reading changes: each post's progress in the list, and the totals. */
export const useInvalidateReading = () => {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.blogAll });
    queryClient.invalidateQueries({ queryKey: queryKeys.readingAll });
  };
};
