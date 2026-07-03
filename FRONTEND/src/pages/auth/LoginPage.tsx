import { useState, type FormEvent } from 'react';
import { useNavigate, useLocation, Link, type Location } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { login } from '@/api/auth';
import { useAuthStore } from '@/store/auth';
import { ROLE_HOME } from '@/constants/roles';
import { ApiError } from '@/types/api';
import { Button, Input, Icon } from '@/components/ui';
import { toast } from '@/store/toast';

interface LoginPageProps {
  /** When provided (e.g. rendered inside AuthModal), used instead of navigating to /register. */
  onSwitchToRegister?: () => void;
}

export function LoginPage({ onSwitchToRegister }: LoginPageProps = {}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setSession = useAuthStore((state) => state.setSession);
  const navigate = useNavigate();
  const location = useLocation();

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: ({ data }) => {
      setSession(data);
      toast.success('Welcome back!');
      const from = (location.state as { from?: Location })?.from?.pathname;
      navigate(from ?? ROLE_HOME[data.user.role], { replace: true });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Login failed. Please try again.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    mutation.mutate({ email, password });
  };

  const handleForgotPassword = () => {
    toast.info('Password resets are handled by your campus IT administrator.');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-primary-50">
          <Icon name="user-circle" className="h-6 w-6 text-primary-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
        <p className="mt-1 text-sm text-gray-500">Sign in to your institutional account</p>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <Input
        type="email"
        label="Institutional Email"
        placeholder="you@campus.edu"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <div>
        <Input
          type={showPassword ? 'text' : 'password'}
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={-1}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} className="h-4 w-4" />
            </button>
          }
        />
        <div className="mt-1.5 text-right">
          <button
            type="button"
            onClick={handleForgotPassword}
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            Forgot password?
          </button>
        </div>
      </div>

      <Button type="submit" isLoading={mutation.isPending} className="w-full">
        Sign In
      </Button>

      <p className="text-center text-sm text-gray-500">
        Don't have an account?{' '}
        {onSwitchToRegister ? (
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-medium text-primary-600 hover:text-primary-700"
          >
            Register
          </button>
        ) : (
          <Link to="/register" className="font-medium text-primary-600 hover:text-primary-700">
            Register
          </Link>
        )}
      </p>

      <p className="text-center text-xs text-gray-400">
        Access is restricted to authorized students, faculty, and staff of the institution.
      </p>
    </form>
  );
}
