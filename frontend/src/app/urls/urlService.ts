import { Url } from './urls';

/**
 * Prefixes an endpoint with the API version and fills in any `:name` path parameters.
 */
const getUrl = (url: Url, pathParameters: Record<string, string | number> = {}): string => {
  const apiVersion = import.meta.env.VITE_API_VERSION;

  return Object.entries(pathParameters).reduce(
    (path, [name, value]) => path.replace(`:${name}`, String(value)),
    `${apiVersion}${url}`,
  );
};

export const urlService = {
  getUrl,
};
