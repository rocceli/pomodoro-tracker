import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionService } from '../services/sessions/sessionService';
import type { SessionResponse, StartSessionRequest } from '../services/sessions/sessionTypes';
import { queryKeys } from './queryKeys';

/**
 * The session being held, fetched from the server rather than held in React state.
 *
 * This is what makes a reload harmless: the timer is reconstructed from the server's startedAt and
 * its pause bookkeeping, so closing the tab mid-pomodoro and coming back shows the time that
 * actually elapsed - and a session paused in one tab is paused in every tab.
 */
export const useActiveSession = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.activeSession,
    queryFn: sessionService.findActive,
    enabled,
    // The elapsed time is recomputed locally every second; only a change of session needs a
    // refetch, and refocusing the tab is when one is most likely to have happened elsewhere.
    staleTime: 30_000,
  });

export const useSessionHistory = (page: number, size: number) =>
  useQuery({
    queryKey: queryKeys.sessionHistory(page, size),
    queryFn: () => sessionService.findHistory(page, size),
    staleTime: 30_000,
  });

/**
 * Invalidating both trees after every mutation is deliberate: finishing a session changes the
 * history and every analytics number, and a dashboard that disagrees with the timer is worse than
 * one that takes an extra request to catch up.
 */
const useSessionMutation = <TVariables>(
  mutationFn: (variables: TVariables) => Promise<SessionResponse>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
      queryClient.invalidateQueries({ queryKey: queryKeys.analyticsAll });
    },
  });
};

export const usePauseSession = () =>
  useSessionMutation((sessionId: number) => sessionService.pause(sessionId));

export const useResumeSession = () =>
  useSessionMutation((sessionId: number) => sessionService.resume(sessionId));

export const useStartSession = () =>
  useSessionMutation((request: StartSessionRequest) => sessionService.start(request));

export const useCompleteSession = () =>
  useSessionMutation((sessionId: number) => sessionService.complete(sessionId));

export const useAbandonSession = () =>
  useSessionMutation((sessionId: number) => sessionService.abandon(sessionId));
