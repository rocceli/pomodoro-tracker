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

export const Register = () => {
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const register = useMutation({
    mutationFn: authService.register,
    onSuccess: (response) => {
      // Registering signs you in; there is no activation email to wait for.
      signIn(response);
      navigate('/timer', { replace: true });
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    register.mutate({ email, password, displayName });
  };

  return (
    <Card className="mx-auto my-12 max-w-sm">
      <CardTitle>Create an account</CardTitle>
      <CardDescription>Track focus sessions and see where your time goes.</CardDescription>

      <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="displayName">Display name</Label>
          <Input
            id="displayName"
            name="displayName"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            required
          />
        </div>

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
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <span className="text-xs text-muted-foreground">At least 8 characters.</span>
        </div>

        <Errors message={register.isError ? messageOf(register.error) : null} />

        <Button type="submit" className="mt-2 w-full" disabled={register.isPending}>
          {register.isPending ? 'Creating…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have one? <Link to="/login">Sign in</Link>
      </p>
    </Card>
  );
};
