import { NavLink } from 'react-router-dom';
import { BarChart3, BookOpen, History, LogOut, Timer } from 'lucide-react';
import { useAuth } from '../../helpers/auth/AuthProvider';
import { cn } from '../../helpers/styles/cn';
import { Button } from '../ui/Button';

const LINKS = [
  { to: '/timer', label: 'Timer', icon: Timer },
  { to: '/history', label: 'History', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/blog', label: 'Blog', icon: BookOpen },
];

export const Header = () => {
  const { user, isAuthenticated, signOut } = useAuth();

  return (
    <header className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-b py-4">
      <span className="flex items-center gap-2 font-bold tracking-tight">
        <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Timer className="size-4" aria-hidden />
        </span>
        Pomodoro Tracker
      </span>

      {isAuthenticated ? (
        <>
          <nav className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:mr-auto sm:w-auto">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium no-underline transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-subtle-foreground hover:bg-accent hover:text-foreground',
                  )
                }
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3 sm:ml-0">
            <span className="text-sm text-subtle-foreground">{user?.displayName}</span>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut aria-hidden />
              Sign out
            </Button>
          </div>
        </>
      ) : null}
    </header>
  );
};
