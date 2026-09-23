import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authService } from '../../../services/auth/authService';
import { messageOf } from '../../../services/apiError';
import { useAuth } from '../../../helpers/auth/AuthProvider';
import { Errors } from '../../reusable/Errors';
import { Button } from '../../ui/Button';
import { Card, CardDescription, CardTitle } from '../../ui/Card';
import { Input, Label } from '../../ui/Input';

export const Login = () => {
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const login = useMutation({
    mutationFn: authService.login,
    onSuccess: (response) => {
      signIn(response);
      navigate('/timer', { replace: true });
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    login.mutate({ email, password });
  };

  return (
    <Card className="mx-auto my-12 max-w-sm">
      <CardTitle>Sign in</CardTitle>
      <CardDescription>Welcome back. Pick up where you left off.</CardDescription>

      <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        <Errors message={login.isError ? messageOf(login.error) : null} />

        <Button type="submit" className="mt-2 w-full" disabled={login.isPending}>
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        No account yet? <Link to="/register">Create one</Link>
      </p>
    </Card>
  );
};
