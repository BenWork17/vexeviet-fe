'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { ApiError, loadSession, signIn, warmUpApi } from '@/lib/api';

const NETWORK_MESSAGE =
  'Không kết nối được tới máy chủ API. Kiểm tra mạng hoặc cấu hình NEXT_PUBLIC_API_URL rồi thử lại.';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (loadSession()) {
      router.replace('/dashboard');
      return;
    }
    setChecked(true);
    warmUpApi();
  }, [router]);

  useEffect(() => {
    if (!pending) {
      setWakingServer(false);
      return;
    }
    const timer = window.setTimeout(() => setWakingServer(true), 3500);
    return () => window.clearTimeout(timer);
  }, [pending]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    setError(null);
    setPending(true);

    try {
      await signIn(trimmedEmail, password);
      router.replace('/dashboard');
    } catch (failure) {
      if (failure instanceof ApiError) {
        if (failure.failure.code === 'NETWORK_ERROR') setError(NETWORK_MESSAGE);
        else setError(failure.failure.message);
      } else {
        setError(NETWORK_MESSAGE);
      }
      setPending(false);
    }
  };

  return (
    <main
      className="grid min-h-screen place-items-center bg-ground px-4 py-10"
      style={{
        backgroundImage:
          'radial-gradient(640px 360px at 50% 0%, rgba(249, 115, 22, 0.08), transparent 70%)',
      }}
    >
      <section className="w-full max-w-[416px] overflow-visible rounded-[20px] border border-border/60 bg-sheet px-6 py-7 shadow-[var(--shadow-card)] sm:px-7 sm:py-8">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#fb923c] via-[#f97316] to-[#ea580c] text-white shadow-[0_8px_18px_-4px_rgba(249,115,22,0.45)]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1">
              <rect x="4" y="5" width="16" height="12" rx="3" />
              <path d="M4 11h16" />
              <circle cx="8" cy="14.5" r="1" fill="currentColor" stroke="none" />
              <circle cx="16" cy="14.5" r="1" fill="currentColor" stroke="none" />
              <path d="M7 17v2M17 17v2" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-sans text-[19px] font-extrabold tracking-tight text-ink">
                VeXe<span className="text-accent">Viet</span>
              </span>
              <span className="rounded-full bg-active px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-ink">
                Operations
              </span>
            </div>
            <p className="text-[12px] text-muted">Cổng quản trị &amp; đối tác nhà xe</p>
          </div>
        </div>

        <h1 className="mt-6 font-sans text-[24px] font-bold tracking-tight text-ink">Đăng nhập quản trị</h1>
        <p className="mt-1 text-[13px] leading-5 text-muted">
          Dùng tài khoản quản trị hoặc tài khoản nhà xe do hệ thống cấp.
        </p>

        <form className="mt-6 flex flex-col gap-4 overflow-visible" onSubmit={onSubmit} noValidate>
          <label className="flex flex-col gap-1.5 overflow-visible">
            <span className="text-[13px] font-bold text-ink">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError(null);
              }}
              placeholder="ten@nhaxe.vn"
              disabled={pending}
              className="h-10 w-full rounded-xl border border-control bg-sheet px-3.5 text-[13.5px] text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-muted focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/25 disabled:cursor-not-allowed disabled:border-rule disabled:bg-raised disabled:text-muted"
            />
          </label>

          <label className="flex flex-col gap-1.5 overflow-visible">
            <span className="text-[13px] font-bold text-ink">Mật khẩu</span>
            <div className="relative overflow-visible">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) setError(null);
                }}
                disabled={pending}
                className="h-10 w-full rounded-xl border border-control bg-sheet pl-3.5 pr-10 text-[13.5px] text-ink transition-[border-color,box-shadow] duration-150 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/25 disabled:cursor-not-allowed disabled:border-rule disabled:bg-raised disabled:text-muted"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={pending}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-active hover:text-accent-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </label>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-pill-negative-bg bg-pill-negative-bg px-3.5 py-2.5 text-[13px] font-medium leading-5 text-pill-negative-ink"
            >
              {error}
            </p>
          ) : null}

          {wakingServer && !error ? (
            <p
              role="status"
              className="rounded-xl border border-accent/25 bg-active px-3.5 py-2.5 text-[12px] font-medium leading-5 text-accent-ink"
            >
              Máy chủ Cloud đang khởi động lại sau thời gian nghỉ, vui lòng đợi thêm giây lát…
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending || !checked}
            aria-busy={pending || undefined}
            className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[14px] font-bold text-white shadow-[0_10px_24px_-6px_rgba(249,115,22,0.48)] transition-all duration-150 hover:bg-accent-deep disabled:cursor-not-allowed disabled:bg-raised disabled:text-muted disabled:shadow-none"
          >
            {pending ? (
              <svg
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : null}
            {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>

        <p className="mt-6 border-t border-rule pt-4 text-small leading-5 text-muted">
          ADMIN xem toàn hệ thống. OPERATOR chỉ thấy dashboard, booking, thanh toán, tuyến, đánh giá và hình ảnh thuộc nhà xe của mình.
        </p>
      </section>
    </main>
  );
}
