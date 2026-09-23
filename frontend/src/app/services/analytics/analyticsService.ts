import { axiosHelper } from '../../helpers/axios/axiosHelper';
import { urlService } from '../../urls/urlService';
import { Url } from '../../urls/urls';
import type { AnalyticsResponse } from './analyticsTypes';

/**
 * The browser's own zone decides which calendar day a session is counted on. Sending it means the
 * numbers agree with the clock on the wall behind the user rather than with UTC.
 */
const browserZoneId = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

const summary = async (days: number): Promise<AnalyticsResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.get<AnalyticsResponse>(urlService.getUrl(Url.ANALYTICS_URL), {
    params: { days, zoneId: browserZoneId() },
  });
  return data;
};

export const analyticsService = {
  summary,
  browserZoneId,
};
