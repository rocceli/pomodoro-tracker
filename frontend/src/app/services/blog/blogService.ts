import { axiosHelper } from '../../helpers/axios/axiosHelper';
import { urlService } from '../../urls/urlService';
import { Url } from '../../urls/urls';
import type { PageResponse } from '../sessions/sessionTypes';
import type { BlogSearchParams, PostResponse } from './blogTypes';

const search = async (params: BlogSearchParams): Promise<PageResponse<PostResponse>> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.get<PageResponse<PostResponse>>(
    urlService.getUrl(Url.BLOG_POSTS_URL),
    {
      params: {
        ...params,
        // A blank search box is "no keyword", not "posts containing the empty string".
        keyword: params.keyword?.trim() || undefined,
        progress: params.progress === 'ALL' ? undefined : params.progress,
      },
    },
  );
  return data;
};

const findBySlug = async (slug: string): Promise<PostResponse> => {
  const instance = axiosHelper.createSecuredInstance();
  const { data } = await instance.get<PostResponse>(urlService.getUrl(Url.BLOG_POST_URL, { slug }));
  return data;
};

export const blogService = {
  search,
  findBySlug,
};
