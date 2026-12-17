'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import {
  Bell,
  Bus,
  ExternalLink,
  Info,
  LogOut,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { canAccessSection, roleLabel } from '@/lib/rbac';
import type { AdminRole, AdminSection } from '@/lib/types';
import { ADMIN_NAV_ITEMS, CommandBar } from './command-bar';
import { useAdminSession } from './session';

const MAIN_WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'http://localhost:8081';

function getInitials(name?: string, email?: string): string {
  const source = (name || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const fallback = (email || 'VX').split('@')[0] ?? 'VX';
  return fallback.slice(0, 2).toUpperCase();
}

function BrandMark({ role }: { role: AdminRole }) {
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-3 focus-visible:rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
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
      <div className="min-w-0 leading-none">
        <div className="flex items-baseline gap-1.5">
          <span className="font-sans text-[20px] font-extrabold tracking-tight text-ink">
            VeXe<span className="text-accent">Viet</span>
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {role === 'ADMIN' ? 'ADMIN' : 'NHÀ XE'}
          </span>
        </div>
      </div>
    </Link>
  );
}

function NavList({
  pathname,
  role,
  onNavigate,
}: {
  pathname: string;
  role: AdminRole;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-0.5 py-4" aria-label="Khu vực quản trị">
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
              'group relative flex h-10 items-center gap-3.5 pl-7 pr-6 text-[15px] transition-colors duration-150',
              active
                ? 'font-bold text-ink hover:bg-active/50'
                : 'font-medium text-muted hover:bg-raised/70 hover:text-ink'
            )}
          >
            <Icon
              className={clsx(
                'h-[18px] w-[18px] shrink-0 transition-colors duration-150',
                active ? 'text-accent' : 'text-subtle group-hover:text-ink'
              )}
              strokeWidth={active ? 2.2 : 1.85}
              aria-hidden="true"
            />
            <span className="truncate">{item.label}</span>
            {active ? (
              <span
                aria-hidden="true"
                className="absolute right-0 top-1/2 h-9 w-1 -translate-y-1/2 rounded-full bg-accent"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarPortalCard({
  role,
  onOpenSearch,
}: {
  role: AdminRole;
  onOpenSearch: () => void;
}) {
  return (
    <div className="px-5 pb-3 pt-7">
      <div
        className="relative rounded-[24px] px-4 pb-4 pt-9 text-center text-white shadow-[0_16px_32px_-10px_rgba(234,88,12,0.45)]"
        style={{
          background: 'linear-gradient(135deg, #fb923c 0%, #f97316 55%, #ea580c 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute -top-7 left-1/2 grid h-14 w-14 -translate-x-1/2 place-items-center rounded-full border-4 border-white bg-gradient-to-br from-[#fb923c] to-[#ea580c] text-white shadow-md"
        >
          <Bus className="h-6 w-6" strokeWidth={2.1} />
        </div>

        <p className="text-[14px] font-extrabold tracking-tight text-white">VeXeViet Cloud</p>
        <p className="mt-0.5 text-[12px] font-medium text-white/90">
          {role === 'ADMIN' ? 'Admin · Điều hành toàn hệ thống' : 'Nhà xe · Quản lý tuyến & vé'}
        </p>

        <div className="mt-3 flex items-center gap-1.5">
          <a
            href={MAIN_WEB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-bold text-accent-deep shadow-xs transition-transform duration-150 hover:scale-[1.01] hover:bg-active"
          >
            <span>Mở Web chính</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={onOpenSearch}
            title="Tìm nhanh (Ctrl+K)"
            aria-label="Tìm nhanh (Ctrl+K)"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function SidebarFooter({
  role,
  email,
  onLogout,
}: {
  role: AdminRole;
  email: string;
  onLogout: () => void;
}) {
  return (
    <div className="shrink-0 border-t border-rule px-5 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-bold text-ink">{roleLabel(role)}</p>
          <p className="truncate text-[11.5px] text-muted" title={email}>
            {email}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          title="Đăng xuất"
          aria-label="Đăng xuất"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-[12px] font-semibold text-muted transition-colors duration-150 hover:bg-active hover:text-accent-ink"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Thoát</span>
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready, logout } = useAdminSession();
  const [drawer, setDrawer] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'none' | 'help' | 'profile'>('none');
  const pillRef = useRef<HTMLDivElement | null>(null);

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
        setOpenMenu('none');
        setCommandOpen((prev) => !prev);
      } else if (event.key === 'Escape') {
        setOpenMenu('none');
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (openMenu === 'none') return;
    const onPointerDown = (event: MouseEvent) => {
      if (pillRef.current && !pillRef.current.contains(event.target as Node)) {
        setOpenMenu('none');
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [openMenu]);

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

  const handleLogout = () => {
    setOpenMenu('none');
    setDrawer(false);
    logout();
    router.replace('/login');
  };

  if (!ready || !session) {
    return (
      <div className="grid min-h-screen place-items-center bg-ground px-4" role="status" aria-live="polite">
        <div className="horizon-card flex items-center gap-3 px-5 py-3.5">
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
  const initials = getInitials(session.name, session.email);
  const isDashboard = activeSection === 'dashboard';

  return (
    <div className="min-h-screen overflow-x-clip bg-ground text-ink">
      <div className="lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
        {/* Desktop Horizon Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-0 flex h-screen flex-col rounded-br-[20px] border-r border-border/50 bg-sheet shadow-[4px_0_24px_-12px_rgba(15,23,42,0.04)]">
            <div className="flex shrink-0 items-center justify-center border-b border-rule px-6 py-6">
              <BrandMark role={session.role} />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <NavList pathname={pathname} role={session.role} />
            </div>

            <SidebarPortalCard role={session.role} onOpenSearch={() => setCommandOpen(true)} />
            <SidebarFooter role={session.role} email={session.email} onLogout={handleLogout} />
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="flex min-w-0 flex-col">
          {/* Horizon Top Header + Floating Pill Toolbar */}
          <header className="px-4 pb-2 pt-4 sm:px-6 sm:pt-5 lg:px-7 lg:pt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawer(true)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border/70 bg-sheet text-ink shadow-xs transition-colors hover:border-accent/40 hover:bg-active hover:text-accent-ink lg:hidden"
                  aria-label="Mở điều hướng"
                  aria-expanded={drawer}
                >
                  <Menu className="h-5 w-5" strokeWidth={1.9} />
                </button>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-muted">
                    Trang quản trị <span className="mx-1 text-subtle">/</span>
                    <span className="text-ink/80">{sectionLabel}</span>
                  </p>
                  <h1 className="truncate font-sans text-[24px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[28px] lg:text-[32px]">
                    {sectionLabel}
                  </h1>
                </div>
              </div>

              {/* Floating White Pill Toolbar */}
              <div ref={pillRef} className="relative w-full sm:w-auto">
                <div className="horizon-pill-bar flex w-full items-center justify-between gap-1.5 px-2.5 py-2 sm:w-auto sm:justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu('none');
                      setCommandOpen(true);
                    }}
                    aria-label="Mở thanh tìm kiếm nhanh (Ctrl+K)"
                    className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-raised pl-3.5 pr-3 text-[13px] text-muted transition-colors duration-150 hover:bg-active/80 hover:text-ink sm:w-[214px] sm:flex-none"
                  >
                    <Search className="h-4 w-4 shrink-0 text-ink/70" aria-hidden="true" />
                    <span className="truncate font-medium">Tìm nhanh…</span>
                    <kbd className="ml-auto hidden rounded-full bg-sheet px-2 py-0.5 font-mono text-[10px] font-semibold text-muted shadow-xs sm:inline">
                      Ctrl K
                    </kbd>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href="/payments"
                      title="Cảnh báo & đối soát thanh toán"
                      aria-label="Cảnh báo & đối soát thanh toán"
                      className="relative grid h-9 w-9 place-items-center rounded-full text-muted transition-colors duration-150 hover:bg-raised hover:text-accent"
                    >
                      <Bell className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                      <span
                        aria-hidden="true"
                        className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-sheet"
                      />
                    </Link>

                    <a
                      href={MAIN_WEB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Mở trang đặt vé VeXeViet"
                      aria-label="Mở trang đặt vé VeXeViet"
                      className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors duration-150 hover:bg-raised hover:text-accent"
                    >
                      <ExternalLink className="h-[17px] w-[17px]" strokeWidth={1.9} aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setOpenMenu((prev) => (prev === 'help' ? 'none' : 'help'))}
                      title="Phím tắt & thông tin phiên"
                      aria-label="Phím tắt & thông tin phiên"
                      aria-expanded={openMenu === 'help'}
                      className={clsx(
                        'grid h-9 w-9 place-items-center rounded-full transition-colors duration-150',
                        openMenu === 'help'
                          ? 'bg-active text-accent'
                          : 'text-muted hover:bg-raised hover:text-accent'
                      )}
                    >
                      <Info className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenMenu((prev) => (prev === 'profile' ? 'none' : 'profile'))}
                      title={session.name || session.email}
                      aria-label="Tài khoản quản trị"
                      aria-expanded={openMenu === 'profile'}
                      className="ml-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#fb923c] via-[#f97316] to-[#ea580c] text-[13px] font-extrabold text-white shadow-[0_6px_14px_-3px_rgba(249,115,22,0.45)] ring-2 ring-white transition-transform duration-150 hover:scale-[1.03]"
                    >
                      {initials}
                    </button>
                  </div>
                </div>

                {/* Shortcuts / Help Popover */}
                {openMenu === 'help' ? (
                  <div
                    role="dialog"
                    aria-label="Phím tắt và phạm vi truy cập"
                    className="absolute right-0 top-[calc(100%+10px)] z-40 w-[280px] max-w-[calc(100vw-32px)] rounded-[18px] border border-border/70 bg-sheet p-4 shadow-[var(--shadow-floating)]"
                  >
                    <div className="flex items-center gap-2 text-[13px] font-bold text-ink">
                      <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
                      <span>Phím tắt thao tác nhanh</span>
                    </div>
                    <ul className="mt-2.5 space-y-2 text-[12.5px] text-muted">
                      <li className="flex items-center justify-between gap-2">
                        <span>Mở tìm kiếm toàn hệ thống</span>
                        <kbd className="rounded-md border border-border bg-raised px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                          Ctrl K
                        </kbd>
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Đóng bảng / hộp thoại</span>
                        <kbd className="rounded-md border border-border bg-raised px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                          Esc
                        </kbd>
                      </li>
                    </ul>
                    <p className="mt-3 border-t border-rule pt-2.5 text-[11.5px] leading-4 text-muted">
                      Phiên hiện tại: <strong className="font-semibold text-ink">{roleLabel(session.role)}</strong>
                    </p>
                  </div>
                ) : null}

                {/* Profile & Quick Sign-Out Popover */}
                {openMenu === 'profile' ? (
                  <div
                    role="dialog"
                    aria-label="Thông tin tài khoản"
                    className="absolute right-0 top-[calc(100%+10px)] z-40 w-[264px] max-w-[calc(100vw-32px)] rounded-[18px] border border-border/70 bg-sheet p-3.5 shadow-[var(--shadow-floating)]"
                  >
                    <div className="flex items-center gap-3 border-b border-rule pb-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#fb923c] to-[#ea580c] text-[13px] font-extrabold text-white">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-bold text-ink">
                          {session.name || roleLabel(session.role)}
                        </p>
                        <p className="truncate text-[12px] text-muted" title={session.email}>
                          {session.email}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between px-1 text-[11.5px]">
                      <span className="text-muted">Phân quyền</span>
                      <span className="rounded-full bg-active px-2 py-0.5 font-bold text-accent-ink">
                        {session.role === 'ADMIN' ? 'ADMIN' : 'NHÀ XE'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-raised text-[13px] font-semibold text-ink transition-colors hover:bg-pill-negative-bg hover:text-pill-negative-ink"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </header>

          {/* Page Content Area */}
          <main className="min-w-0 flex-1 px-4 pb-8 pt-2 sm:px-6 lg:px-7">
            {isDashboard ? children : <div className="horizon-card min-w-0 p-4 sm:p-6">{children}</div>}
          </main>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Điều hướng quản trị">
          <button
            type="button"
            aria-label="Đóng điều hướng"
            onClick={() => setDrawer(false)}
            className="absolute inset-0 bg-ink/30 backdrop-blur-[2px] transition-opacity duration-150"
          />
          <div className="absolute inset-y-0 left-0 flex w-[272px] max-w-[85vw] flex-col rounded-r-[20px] bg-sheet shadow-2xl transition-transform duration-150">
            <div className="flex shrink-0 items-center justify-between border-b border-rule px-5 py-5">
              <BrandMark role={session.role} />
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="grid h-8 w-8 place-items-center rounded-xl text-muted transition-colors hover:bg-active hover:text-accent-ink"
                aria-label="Đóng điều hướng"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <NavList pathname={pathname} role={session.role} onNavigate={() => setDrawer(false)} />
            </div>
            <SidebarPortalCard
              role={session.role}
              onOpenSearch={() => {
                setDrawer(false);
                setCommandOpen(true);
              }}
            />
            <SidebarFooter role={session.role} email={session.email} onLogout={handleLogout} />
          </div>
        </div>
      ) : null}

      <CommandBar open={commandOpen} role={session.role} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
