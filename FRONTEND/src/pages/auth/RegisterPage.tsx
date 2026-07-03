import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { register as registerRequest } from '@/api/auth';
import { ApiError } from '@/types/api';
import { Button, Input, Icon } from '@/components/ui';
import { toast } from '@/store/toast';

const registerSchema = z.object({
  schoolId: z.string().trim().min(1, 'School ID is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().trim().optional(),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

interface RegisterPageProps {
  /** When provided (e.g. rendered inside AuthModal), used instead of navigating to /login. */
  onSwitchToLogin?: () => void;
}

export function RegisterPage({ onSwitchToLogin }: RegisterPageProps = {}) {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const mutation = useMutation({
    mutationFn: registerRequest,
    onSuccess: (res) => {
      const { fullName, role } = res.data;
      toast.success(
        `Account created for ${fullName} (${role.replace(/_/g, ' ')}). An administrator must approve it before you can sign in.`
      );
      if (onSwitchToLogin) {
        onSwitchToLogin();
      } else {
        navigate('/login', { replace: true });
      }
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Registration failed. Please try again.');
    },
  });

  const onSubmit = (values: RegisterFormValues) => {
    setServerError(null);
    mutation.mutate({ ...values, phone: values.phone || undefined });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div>
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-primary-50">
          <Icon name="key" className="h-6 w-6 text-primary-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Create account</h2>
        <p className="mt-1 text-sm text-gray-500">
          Enter your institutional School ID to register. Your name, email and role are
          automatically determined from the university registry.
        </p>
      </div>

      {serverError && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>
      )}

      <Input
        label="School ID"
        placeholder="e.g. STU2024001"
        autoComplete="username"
        error={errors.schoolId?.message}
        {...register('schoolId')}
      />

      <Input
        type={showPassword ? 'text' : 'password'}
        label="Password"
        autoComplete="new-password"
        error={errors.password?.message}
        helperText={!errors.password ? 'At least 8 characters.' : undefined}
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
        {...register('password')}
      />

      <Input label="Phone (optional)" error={errors.phone?.message} {...register('phone')} />

      <div className="rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-700">
        Your School ID is provided by the institution (e.g. <strong>STU2024001</strong>,{' '}
        <strong>FAC2024001</strong>). Contact your administrator if you do not have one.
      </div>

      <Button type="submit" isLoading={mutation.isPending} className="mt-2 w-full">
        Create account
      </Button>

      <p className="text-center text-sm text-gray-500">
        Already have an account?{' '}
        {onSwitchToLogin ? (
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-medium text-primary-600 hover:text-primary-700"
          >
            Sign in
          </button>
        ) : (
          <Link to="/login" className="font-medium text-primary-600 hover:text-primary-700">
            Sign in
          </Link>
        )}
      </p>
    </form>
  );
}
