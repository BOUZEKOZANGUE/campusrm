import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { changePassword } from '@/api/auth';
import { ApiError } from '@/types/api';
import { Button, Input, Icon } from '@/components/ui';
import { toast } from '@/store/toast';
import { useAuthStore } from '@/store/auth';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

type VisibleField = 'currentPassword' | 'newPassword' | 'confirmPassword';

export function ChangePasswordPage() {
  const [visible, setVisible] = useState<Record<VisibleField, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  });

  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      toast.success('Password updated successfully.');
      reset();
      navigate(-1);
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Unable to update password. Please try again.');
    },
  });

  const onSubmit = (values: ChangePasswordFormValues) => {
    setServerError(null);
    mutation.mutate({ currentPassword: values.currentPassword, newPassword: values.newPassword });
  };

  const toggle = (field: VisibleField) => setVisible((v) => ({ ...v, [field]: !v[field] }));

  const eyeToggle = (field: VisibleField) => (
    <button
      type="button"
      onClick={() => toggle(field)}
      className="text-gray-400 hover:text-gray-600"
      aria-label={visible[field] ? 'Hide password' : 'Show password'}
      tabIndex={-1}
    >
      <Icon name={visible[field] ? 'eye-off' : 'eye'} className="h-4 w-4" />
    </button>
  );

  return (
    <div className="mx-auto max-w-md rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <h1 className="text-xl font-semibold text-gray-900">Change Password</h1>
      <p className="mt-1 text-sm text-gray-500">Update the password used to sign in to CampusRM.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4">
        {serverError && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}

        {/* Hidden username hint so the browser's autofill scopes the saved-password
            lookup to this account, instead of guessing among other localhost logins. */}
        <input
          type="text"
          name="email"
          autoComplete="username"
          value={user?.email ?? ''}
          readOnly
          hidden
          tabIndex={-1}
          aria-hidden="true"
        />

        <Input
          type={visible.currentPassword ? 'text' : 'password'}
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          rightElement={eyeToggle('currentPassword')}
          {...register('currentPassword')}
        />

        <Input
          type={visible.newPassword ? 'text' : 'password'}
          label="New password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          helperText={!errors.newPassword ? 'At least 8 characters.' : undefined}
          rightElement={eyeToggle('newPassword')}
          {...register('newPassword')}
        />

        <Input
          type={visible.confirmPassword ? 'text' : 'password'}
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          rightElement={eyeToggle('confirmPassword')}
          {...register('confirmPassword')}
        />

        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Update password
          </Button>
        </div>
      </form>
    </div>
  );
}
