import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { blogService } from '../services/blog/blogService';
import type { BlogSearchParams } from '../services/blog/blogTypes';
import { queryKeys } from './queryKeys';

export const useBlogPosts = (params: BlogSearchParams) =>
  useQuery({
    queryKey: queryKeys.blogPosts(params),
    queryFn: () => blogService.search(params),
    // Changing a filter keeps the old list on screen until the new one lands, rather than
    // flashing "Loading…" over the filters the user is still using.
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

export const useBlogPost = (slug: string) =>
  useQuery({
    queryKey: queryKeys.blogPost(slug),
    queryFn: () => blogService.findBySlug(slug),
    staleTime: 60_000,
  });
