'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMyBookings } from '@/lib/hooks/useBookings';
import { useAuth } from '@/lib/hooks/useAuth';
import { UnifiedTripHub } from '@/components/features/profile/trip-hub';
import { Spinner } from '@/components/ui/spinner';
import { FadeIn } from '@/components/motion';

export default function BookingsDashboardPage() {
  const [isMounted, setIsMounted] = useState(false);
  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    data: rawBookings = [],
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useMyBookings(Boolean(user));
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && !isAuthLoading && !user) {
      router.replace('/login?redirect=/profile/bookings');
    }
  }, [isMounted, user, isAuthLoading, router]);

  if (!isMounted || isAuthLoading || !user) {
    const showRedirecting = isMounted && !isAuthLoading && !user;
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-background px-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
          <Spinner
            size="sm"
            label={showRedirecting ? 'Đang chuyển đến trang đăng nhập' : 'Đang kiểm tra đăng nhập'}
          />
          <span>
            {showRedirecting
              ? 'Đang chuyển đến trang đăng nhập…'
              : 'Đang kiểm tra phiên đăng nhập…'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <FadeIn className="container mx-auto max-w-6xl px-4 py-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-accent-foreground">
              Tài khoản VeXeViet · Trip Hub
            </p>
            <h1 className="font-display text-3xl text-foreground">Vé của tôi</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Quản lý toàn bộ vé sắp đi, đơn chờ thanh toán, lịch sử chuyến đi và thẻ QR ngoại tuyến.
            </p>
          </div>
          <Link
            href="/profile"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
          >
            Quản lý hồ sơ
          </Link>
        </div>

        <UnifiedTripHub
          rawBookings={rawBookings}
          isLoading={loading}
          isError={isError}
          error={error}
          onRetry={() => refetch()}
        />
      </FadeIn>
    </div>
  );
}
