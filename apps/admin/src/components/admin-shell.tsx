'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Menu, Search, X } from 'lucide-react';
import { canAccessSection, roleLabel } from '@/lib/rbac';
import type { AdminSection } from '@/lib/types';
import { ADMIN_NAV_ITEMS, CommandBar } from './command-bar';
import { useAdminSession } from './session';

function NavList({
  pathname,
  role,
  onNavigate,
}: {
  pathname: string;
  role: Parameters<typeof canAccessSection>[0];
  onNavigate?: () => void;
}) {
  return (
    <nav className="mt-6 space-y-0.5" aria-label="Khu vực quản trị">
      {ADMIN_NAV_ITEMS.map((item) => {
        if (!canAccessSection(role, item.section)) return null;
        const Icon = item.icon;
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={clsx(
              'relative flex h-9 items-center gap-2.5 rounded-control pl-3 pr-2 text-[13px] transition-colors duration-[120ms]',
              active ? 'bg-active font-semibold text-ink' : 'font-normal text-muted hover:bg-active hover:text-ink'
            )}
          >
            {active ? (
              <span aria-hidden="true" className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-[1px] bg-accent" />
            ) : null}
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready, logout } = useAdminSession();
  const [drawer, setDrawer] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    if (ready && !session) router.replace('/login');
  }, [ready, router, session]);

  const activeSection = useMemo<AdminSection>(() => {
    const match = ADMIN_NAV_ITEMS.find((item) => pathname.startsWith(item.href));
    return match?.section ?? 'dashboard';
  }, [pathname]);

  useEffect(() => {
    if (ready && session && !canAccessSection(session.role, activeSection)) {
      router.replace('/dashboard');
    }
  }, [activeSection, ready, router, session]);

  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (!drawer) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawer(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawer]);

  if (!ready || !session) {
    return (
      <div className="grid min-h-screen place-items-center bg-ground px-4" role="status" aria-live="polite">
        <div className="flex items-center gap-3 rounded-card border border-border bg-sheet px-5 py-3.5">
          <svg
            className="h-4 w-4 animate-spin text-accent motion-reduce:animate-none"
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
          <span className="text-[13px] font-semibold text-ink">Đang xác thực phiên quản trị…</span>
        </div>
      </div>
    );
  }

  const sectionLabel = ADMIN_NAV_ITEMS.find((item) => item.section === activeSection)?.label ?? 'Tổng quan';

  return (
    <div className="min-h-screen overflow-x-clip bg-ground">
      <div className="lg:grid lg:grid-cols-[228px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-0 flex h-screen flex-col px-5 py-5">
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-control bg-accent text-[12px] font-semibold text-white">
                VX
              </span>
              <span className="font-display text-section text-ink">VeXeViet</span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-0.5">
              <NavList pathname={pathname} role={session.role} />
            </div>

            <div className="mt-4 shrink-0 border-t border-border pt-4">
              <p className="text-small font-semibold text-ink">{roleLabel(session.role)}</p>
              <p className="mt-0.5 truncate text-small text-muted">{session.email}</p>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.replace('/login');
                }}
                className="mt-2 h-8 rounded-control px-2 text-[13px] text-muted transition-colors duration-[120ms] hover:bg-active hover:text-ink"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 px-2 pb-2 lg:pl-0 lg:pr-2">
          <header className="flex h-12 items-center justify-between gap-3 px-2 sm:px-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDrawer(true)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-control text-ink transition-colors duration-[120ms] hover:bg-active lg:hidden"
                aria-label="Mở điều hướng"
                aria-expanded={drawer}
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <p className="truncate text-[13px] font-medium text-muted">{sectionLabel}</p>
            </div>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Mở thanh tìm kiếm nhanh (Ctrl+K)"
              className="inline-flex h-8 shrink-0 items-center gap-2 rounded-control border border-border bg-sheet px-2.5 text-[12px] text-muted transition-colors duration-[120ms] hover:border-control hover:bg-active hover:text-ink"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Tìm nhanh trang, mã vé, tuyến…</span>
              <span className="sm:hidden">Tìm nhanh</span>
              <kbd className="hidden rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted sm:inline">
                Ctrl K
              </kbd>
            </button>
          </header>

          <main className="min-h-[calc(100vh-56px)] min-w-0 rounded-sheet border border-border bg-sheet px-4 py-5 sm:px-6 sm:py-6">
            {children}
          </main>
        </div>
      </div>

      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Điều hướng quản trị">
          <button
            type="button"
            aria-label="Đóng điều hướng"
            onClick={() => setDrawer(false)}
            className="absolute inset-0 bg-ink/20 transition-opacity duration-[160ms]"
          />
          <div className="absolute inset-y-0 left-0 flex w-[264px] max-w-[85vw] flex-col bg-ground px-4 py-5 transition-transform duration-[160ms]">
            <div className="flex shrink-0 items-center justify-between">
              <span className="font-display text-section text-ink">VeXeViet</span>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="grid h-8 w-8 place-items-center rounded-control text-muted transition-colors duration-[120ms] hover:bg-active hover:text-ink"
                aria-label="Đóng điều hướng"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-0.5">
              <NavList pathname={pathname} role={session.role} onNavigate={() => setDrawer(false)} />
            </div>
            <div className="mt-4 shrink-0 border-t border-border pt-4">
              <p className="text-small font-semibold text-ink">{roleLabel(session.role)}</p>
              <p className="mt-0.5 truncate text-small text-muted">{session.email}</p>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.replace('/login');
                }}
                className="mt-2 h-8 rounded-control px-2 text-[13px] text-muted transition-colors duration-[120ms] hover:bg-active hover:text-ink"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <CommandBar open={commandOpen} role={session.role} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
