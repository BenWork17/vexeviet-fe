'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useUpdateProfile } from '@/lib/hooks/useAuth';
import { getErrorMessage } from '@/lib/api/client';
import { useToast } from '@/components/error/ToastProvider';
import { UnifiedTripHub } from './trip-hub';
import { User } from '@vexeviet/types';
import {
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

type ProfileFormValues = {
  firstName: string;
  lastName: string;
  phone: string;
};

export function ProfileForm({ user }: { user: User }) {
  const updateProfileMutation = useUpdateProfile();
  const { showSuccess, showError } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    defaultValues: {
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
    },
  });

  useEffect(() => {
    reset({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
    });
  }, [user.firstName, user.lastName, user.phone, reset]);

  const onSubmit = async (data: ProfileFormValues) => {
    try {
      await updateProfileMutation.mutateAsync(data);
      reset(data);
      showSuccess('Cập nhật thông tin thành công!');
    } catch (error) {
      showError('Lỗi', getErrorMessage(error) || 'Cập nhật thất bại. Vui lòng thử lại.');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <ProfileInput
          label="Họ"
          icon={UserRound}
          autoComplete="family-name"
          error={errors.lastName?.message}
          inputProps={register('lastName', {
            required: 'Vui lòng nhập họ',
            minLength: { value: 1, message: 'Họ phải có ít nhất 1 ký tự' },
          })}
        />
        <ProfileInput
          label="Tên"
          icon={UserRound}
          autoComplete="given-name"
          error={errors.firstName?.message}
          inputProps={register('firstName', {
            required: 'Vui lòng nhập tên',
            minLength: { value: 1, message: 'Tên phải có ít nhất 1 ký tự' },
          })}
        />
        <ProfileReadOnlyField
          label="Email"
          value={user.email || 'Chưa có email'}
          icon={Mail}
          note="Email không thể thay đổi tại đây"
        />
        <ProfileInput
          label="Số điện thoại"
          icon={Phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+84901234567"
          helperText="Định dạng: +84901234567 hoặc 0901234567"
          error={errors.phone?.message}
          inputProps={register('phone', {
            pattern: {
              value: /^\+?[0-9]{10,15}$/,
              message: 'Số điện thoại không hợp lệ (10-15 số)',
            },
          })}
        />
      </div>

      <div className="rounded-lg border border-border bg-muted p-4 md:p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base text-foreground">Bảo mật và xác thực</h3>
            <p className="text-sm text-muted-foreground">Theo dõi các kênh liên hệ đã được xác minh.</p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <AccountStatusCard label="Email xác thực" verified={user.isEmailVerified} />
          <AccountStatusCard label="Số điện thoại" verified={user.isPhoneVerified} />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={updateProfileMutation.isPending || !isDirty}
          aria-busy={updateProfileMutation.isPending}
          className="inline-flex h-[42px] items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          {updateProfileMutation.isPending ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
              Đang lưu...
            </span>
          ) : (
            'Lưu thay đổi'
          )}
        </button>
        {!isDirty && <p className="text-sm text-muted-foreground">Không có thay đổi nào cần lưu.</p>}
      </div>
    </form>
  );
}

function ProfileInput({
  label,
  icon: Icon,
  error,
  helperText,
  inputProps,
  placeholder,
  type = 'text',
  inputMode,
  autoComplete,
}: {
  label: string;
  icon: typeof UserRound;
  error?: string;
  helperText?: string;
  placeholder?: string;
  type?: React.HTMLInputTypeAttribute;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
  inputProps: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-foreground">{label}</span>
      <span
        className={`flex h-[42px] items-center gap-2.5 rounded-md border bg-field px-3.5 transition-colors duration-150 ${
          error
            ? 'border-error ring-[3px] ring-error-soft'
            : 'border-input hover:border-primary focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/15'
        }`}
      >
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          {...inputProps}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          placeholder={placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground"
        />
      </span>
      {error ? (
        <span className="mt-1 block text-xs text-error-ink">{error}</span>
      ) : helperText ? (
        <span className="mt-1 block text-xs text-muted-foreground">{helperText}</span>
      ) : null}
    </label>
  );
}

function ProfileReadOnlyField({
  label,
  value,
  icon: Icon,
  note,
}: {
  label: string;
  value: string;
  icon: typeof Mail;
  note: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-foreground">{label}</span>
      <span className="flex h-[42px] items-center gap-2.5 rounded-md border border-border bg-muted px-3.5 text-sm font-medium text-muted-foreground">
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          value={value}
          disabled
          className="h-full min-w-0 flex-1 bg-transparent text-muted-foreground outline-none"
        />
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">{note}</span>
    </label>
  );
}

function AccountStatusCard({ label, verified }: { label: string; verified: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-card px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">
          {verified ? 'Có thể nhận thông báo quan trọng' : 'Nên xác thực để bảo vệ tài khoản'}
        </p>
      </div>
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-semibold ${
          verified ? 'bg-success-soft text-success-ink' : 'bg-warning-soft text-warning-ink'
        }`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        {verified ? 'Đã xác thực' : 'Chưa xác thực'}
      </span>
    </div>
  );
}

export interface ProfileBookingItem {
  id?: string;
  bookingId?: string;
  bookingCode?: string;
  status: string;
  paymentDeadline?: string;
  createdAt?: string;
  totalAmount?: number;
  totalPrice?: number | { amount?: number; total?: number };
  seats?: string[];
  passengers?: Array<{ seatNumber?: string }>;
  operator?: { name?: string };
  route?: {
    name?: string;
    origin?: string;
    destination?: string;
    departureTime?: string;
    busType?: string;
    operator?: { name?: string };
  };
}

export function BookingHistoryList({
  bookings,
  isLoading,
  error,
  onRetry,
}: {
  bookings: ProfileBookingItem[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  return (
    <UnifiedTripHub
      rawBookings={bookings}
      isLoading={isLoading}
      isError={Boolean(error)}
      error={error ? new Error(error) : null}
      onRetry={onRetry}
    />
  );
}
