import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { axiosHelper } from '../axios/axiosHelper';
import { jwtHelper } from '../jwt/jwtHelper';
import type { AuthResponse } from '../../services/auth/authTypes';

export interface AuthenticatedUser {
  userId: number;
  email: string;
  displayName: string;
}

interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  /** False only for the first tick, while the stored token is being read. */
  isLoading: boolean;
  signIn: (response: AuthResponse) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USER_KEY = 'pomodoro.user';

const readStoredUser = (): AuthenticatedUser | null => {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthenticatedUser) : null;
  } catch {
    return null;
  }
};

/**
 * Holds the session.
 *
 * The token is read synchronously in the initial state rather than in an effect, so the very first
 * render already knows whether there is a session. Doing it in an effect is the classic bug in
 * this shape of app: a hard load of a protected route is decided one render before the effect
 * runs, and always bounces to the login page.
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();

  const [user, setUser] = useState<AuthenticatedUser | null>(() => {
    const token = jwtHelper.getToken();

    if (!token || jwtHelper.isExpired(jwtHelper.decode(token))) {
      jwtHelper.removeToken();
      return null;
    }

    return readStoredUser();
  });

  const signOut = useCallback(() => {
    jwtHelper.removeToken();

    try {
      window.localStorage.removeItem(USER_KEY);
    } catch {
      // Nothing to do.
    }

    setUser(null);
    // Otherwise the next person to log in on this browser sees the previous person's cached
    // sessions for a moment before the refetch lands.
    queryClient.clear();
  }, [queryClient]);

  const signIn = useCallback((response: AuthResponse) => {
    const authenticatedUser: AuthenticatedUser = {
      userId: response.userId,
      email: response.email,
      displayName: response.displayName,
    };

    jwtHelper.setToken(response.token);

    try {
      window.localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
    } catch {
      // Nothing to do: the session will not survive a reload.
    }

    setUser(authenticatedUser);
  }, []);

  // A 401 from anywhere means the token the server saw is no good, whatever this tab believed.
  useEffect(() => {
    axiosHelper.setSessionExpiredListener(signOut);
    return () => axiosHelper.setSessionExpiredListener(() => {});
  }, [signOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading: false,
      signIn,
      signOut,
    }),
    [user, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }

  return context;
};
