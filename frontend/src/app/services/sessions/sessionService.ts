import { axiosHelper } from '../../helpers/axios/axiosHelper';
import { urlService } from '../../urls/urlService';
import { Url } from '../../urls/urls';
import type { PageResponse, SessionResponse, StartSessionRequest } from './sessionTypes';

const start = async (request: StartSessionRequest): Promise<SessionResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<SessionResponse>(
    urlService.getUrl(Url.SESSIONS_URL),
    request,
  );
  return data;
};

const pause = async (sessionId: number): Promise<SessionResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<SessionResponse>(
    urlService.getUrl(Url.PAUSE_SESSION_URL, { sessionId }),
  );
  return data;
};

const resume = async (sessionId: number): Promise<SessionResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<SessionResponse>(
    urlService.getUrl(Url.RESUME_SESSION_URL, { sessionId }),
  );
  return data;
};

const complete = async (sessionId: number): Promise<SessionResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<SessionResponse>(
    urlService.getUrl(Url.COMPLETE_SESSION_URL, { sessionId }),
  );
  return data;
};

const abandon = async (sessionId: number): Promise<SessionResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<SessionResponse>(
    urlService.getUrl(Url.ABANDON_SESSION_URL, { sessionId }),
  );
  return data;
};

/**
 * The session being held - running or paused - or null when there is none.
 *
 * The endpoint answers 204 rather than 404 for "nothing running", because no timer is a normal
 * state rather than a missing resource - so an empty body is mapped to null instead of throwing.
 */
const findActive = async (): Promise<SessionResponse | null> => {
  const instance = axiosHelper.createSecuredInstance();
  const response = await instance.get<SessionResponse | ''>(
    urlService.getUrl(Url.ACTIVE_SESSION_URL),
  );

  return response.status === 204 || !response.data ? null : (response.data as SessionResponse);
};

const findHistory = async (page: number, size: number): Promise<PageResponse<SessionResponse>> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.get<PageResponse<SessionResponse>>(
    urlService.getUrl(Url.SESSIONS_URL),
    { params: { page, size } },
  );
  return data;
};

export const sessionService = {
  start,
  pause,
  resume,
  complete,
  abandon,
  findActive,
  findHistory,
};
