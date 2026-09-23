const tokenKey = (): string => import.meta.env.VITE_JWT_TOKEN_KEY;

const getToken = (): string | null => {
  try {
    return window.localStorage.getItem(tokenKey());
  } catch {
    // Private windows and browsers set to block site data throw on access rather than returning
    // null. Being logged out is a better outcome than a white screen.
    return null;
  }
};

const setToken = (token: string): void => {
  try {
    window.localStorage.setItem(tokenKey(), token);
  } catch {
    // Nothing to do: the session simply will not survive a reload.
  }
};

const removeToken = (): void => {
  try {
    window.localStorage.removeItem(tokenKey());
  } catch {
    // As above.
  }
};

type JwtPayload = {
  sub?: string;
  exp?: number;
  userId?: number;
  displayName?: string;
};

/**
 * Reads the payload without verifying the signature, which is all a browser can do and all it
 * needs to do: the token is only trusted here to decide what to render. Every actual permission
 * is decided by the server, which does verify it.
 */
const decode = (token: string): JwtPayload | null => {
  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }

    const normalised = payload.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(normalised)) as JwtPayload;
  } catch {
    return null;
  }
};

const isExpired = (payload: JwtPayload | null): boolean => {
  if (!payload?.exp) {
    return true;
  }

  return payload.exp * 1000 <= Date.now();
};

export const jwtHelper = {
  getToken,
  setToken,
  removeToken,
  decode,
  isExpired,
};

export type { JwtPayload };
