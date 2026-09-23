import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './app/helpers/auth/AuthProvider';
import { AnonymousRoute } from './app/helpers/routes/AnonymousRoute';
import { ProtectedRoute } from './app/helpers/routes/ProtectedRoute';
import { Header } from './app/components/layout/Header';
import { Login } from './app/components/pages/login/Login';
import { Register } from './app/components/pages/register/Register';
import { Timer } from './app/components/pages/timer/Timer';
import { History } from './app/components/pages/history/History';
import { Analytics } from './app/components/pages/analytics/Analytics';
import { Blog } from './app/components/pages/blog/Blog';
import { BlogPost } from './app/components/pages/blog/BlogPost';

/**
 * Retry is off. Every mutation here is a state change the user asked for, and the failures that
 * matter - 409 because a timer is already running, 422 because a duration is out of bounds - are
 * answers, not blips. Retrying them just delays the message.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: true },
    mutations: { retry: 0 },
  },
});

export const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <div className="mx-auto max-w-4xl px-4 pb-12">
          <Header />

          <Routes>
            <Route element={<AnonymousRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/timer" element={<Timer />} />
              <Route path="/history" element={<History />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
            </Route>

            <Route path="*" element={<Navigate to="/timer" replace />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);
