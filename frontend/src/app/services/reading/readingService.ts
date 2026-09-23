import { axiosHelper } from '../../helpers/axios/axiosHelper';
import { urlService } from '../../urls/urlService';
import { Url } from '../../urls/urls';
import type { ReadingResponse, ReadingSummaryResponse } from './readingTypes';

/** Starts or resumes reading a post. The server never credits the time since the last visit. */
const open = async (postId: number): Promise<ReadingResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<ReadingResponse>(urlService.getUrl(Url.READING_URL), {
    postId,
  });
  return data;
};

/**
 * "The post is still on screen, and the reader has scrolled this far." Deliberately no duration:
 * the server measures the time between heartbeats itself.
 */
const heartbeat = async (readingId: number, scrollPercent: number): Promise<ReadingResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<ReadingResponse>(
    urlService.getUrl(Url.READING_HEARTBEAT_URL, { readingId }),
    { scrollPercent },
  );
  return data;
};

const confirmEngagement = async (readingId: number, token: string): Promise<ReadingResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.post<ReadingResponse>(
    urlService.getUrl(Url.READING_ENGAGEMENT_URL, { readingId }),
    { token },
  );
  return data;
};

const summary = async (): Promise<ReadingSummaryResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.get<ReadingSummaryResponse>(
    urlService.getUrl(Url.READING_SUMMARY_URL),
  );
  return data;
};

export const readingService = {
  open,
  heartbeat,
  confirmEngagement,
  summary,
};
