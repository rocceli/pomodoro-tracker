import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

/**
 * Keeps a logged in user off the login and register pages.
 */
export const AnonymousRoute = () => {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/timer" replace />;
  }

  return <Outlet />;
};
