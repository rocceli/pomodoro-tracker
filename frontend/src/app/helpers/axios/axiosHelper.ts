import axios, { type AxiosInstance } from 'axios';
import { envHelper } from '../env/envHelper';
import { jwtHelper } from '../jwt/jwtHelper';

/**
 * Called when the server says the token is no longer good. AuthProvider registers itself here on
 * mount, which keeps this module free of React and free of the router - a service can import it
 * without dragging a component tree along.
 */
type SessionExpiredListener = () => void;

let onSessionExpired: SessionExpiredListener = () => {};

const setSessionExpiredListener = (listener: SessionExpiredListener): void => {
  onSessionExpired = listener;
};

const baseConfig = () => ({
  baseURL: import.meta.env.VITE_BASE_URL || undefined,
  timeout: envHelper.asNumber(import.meta.env.VITE_TIMEOUT, 15000),
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Unlike the request interceptor, this one does not navigate. It clears the dead session and lets
 * the error travel on to React Query, which is what decides whether the screen shows a message,
 * a retry, or nothing at all.
 */
const configureResponseInterceptor = (instance: AxiosInstance): void => {
  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        jwtHelper.removeToken();
        onSessionExpired();
      }

      return Promise.reject(error);
    },
  );
};

/**
 * For the two endpoints that have no session yet: register and login.
 */
const createUnsecuredInstance = (): AxiosInstance => {
  const instance = axios.create(baseConfig());
  configureResponseInterceptor(instance);
  return instance;
};

/**
 * For everything else. The token is read per request rather than captured when the instance is
 * built, so logging in and out during a session cannot leave a stale header behind.
 */
const createSecuredInstance = (): AxiosInstance => {
  const instance = axios.create(baseConfig());

  instance.interceptors.request.use((config) => {
    const token = jwtHelper.getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  configureResponseInterceptor(instance);
  return instance;
};

export const axiosHelper = {
  createSecuredInstance,
  createUnsecuredInstance,
  setSessionExpiredListener,
};
