'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import {
  Activity,
  ArrowRight,
  Bus,
  CreditCard,
  ImageIcon,
  LayoutDashboard,
  Loader2,
  Route,
  Search,
  Star,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { request } from '@/lib/api';
import { notifyCommandNavigation } from '@/lib/use-search-query';
import { canAccessSection } from '@/lib/rbac';
import { formatVnd } from '@/lib/format';
import { bookingMark } from '@/lib/status';
import type {
  AdminBooking,
  AdminRole,
  AdminRoute,
  AdminSection,
  AdminUser,
  ListResponse,
} from '@/lib/types';

export type NavCommandItem = {
  href: string;
  section: AdminSection;
  label: string;
  keywords: string;
  icon: LucideIcon;
};

export const ADMIN_NAV_ITEMS: NavCommandItem[] = [
  { href: '/dashboard', section: 'dashboard', label: 'Tổng quan', keywords: 'dashboard tong quan bao cao bieu do', icon: LayoutDashboard },
  { href: '/bookings', section: 'bookings', label: 'Đơn đặt vé', keywords: 'booking don dat ve hanh khach ghe', icon: Ticket },
  { href: '/payments', section: 'payments', label: 'Thanh toán', keywords: 'payment thanh toan giao dich vnpay vietqr doi soat', icon: CreditCard },
  { href: '/routes', section: 'routes', label: 'Tuyến xe', keywords: 'route tuyen xe lich trinh gia ve ghe', icon: Route },
  { href: '/reviews', section: 'reviews', label: 'Đánh giá', keywords: 'review danh gia sao phan hoi', icon: Star },
  { href: '/operator-images', section: 'operator-images', label: 'Hình ảnh nhà xe', keywords: 'hinh anh nha xe avatar noi that ngoai that', icon: ImageIcon },
  { href: '/operators', section: 'operators', label: 'Nhà xe', keywords: 'operator nha xe doi tac', icon: Bus },
  { href: '/users', section: 'users', label: 'Người dùng', keywords: 'user nguoi dung tai khoan khach hang', icon: Users },
  { href: '/audit-logs', section: 'audit-logs', label: 'Nhật ký hệ thống', keywords: 'audit log nhat ky he thong thao tac', icon: Activity },
];

type PaletteOption = {
  id: string;
  group: 'pages' | 'bookings' | 'routes' | 'users' | 'shortcuts';
  title: string;
  subtitle?: string;
  badge?: string;
  href: string;
  icon: LucideIcon;
};

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function CommandBar({
  open,
  role,
  onClose,
}: {
  open: boolean;
  role: AdminRole;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [routes, setRoutes] = useState<AdminRoute[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [lookupError, setLookupError] = useState(false);

  const allowedNav = useMemo(
    () => ADMIN_NAV_ITEMS.filter((item) => canAccessSection(role, item.section)),
    [role]
  );

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      setBookings([]);
      setRoutes([]);
      setUsers([]);
      setLookupError(false);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setBookings([]);
      setRoutes([]);
      setUsers([]);
      setSearching(false);
      setLookupError(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setLookupError(false);

      const routePath = role === 'OPERATOR' ? '/routes/my/routes' : '/routes/admin/all';
      const tasks: Array<Promise<void>> = [
        request<ListResponse<AdminBooking>>('/bookings/admin/all', {
          query: { q: trimmed, limit: 5, page: 1 },
          signal: controller.signal,
        })
          .then((res) => setBookings(res.data ?? []))
          .catch(() => {
            if (!controller.signal.aborted) {
              setBookings([]);
              setLookupError(true);
            }
          }),
        request<ListResponse<AdminRoute>>(routePath, {
          query: { q: trimmed, limit: 5, page: 1 },
          signal: controller.signal,
        })
          .then((res) => setRoutes(res.data ?? []))
          .catch(() => {
            if (!controller.signal.aborted) {
              setRoutes([]);
              setLookupError(true);
            }
          }),
      ];

      if (role === 'ADMIN') {
        tasks.push(
          request<ListResponse<AdminUser>>('/users/admin/all', {
            query: { q: trimmed, limit: 4, page: 1 },
            signal: controller.signal,
          })
            .then((res) => setUsers(res.data ?? []))
            .catch(() => {
              if (!controller.signal.aborted) {
                setUsers([]);
                setLookupError(true);
              }
            })
        );
      }

      await Promise.all(tasks);
      if (!controller.signal.aborted) setSearching(false);
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, role]);

  const options = useMemo<PaletteOption[]>(() => {
    const trimmed = query.trim();
    const norm = stripDiacritics(trimmed);

    const matchedPages: PaletteOption[] = allowedNav
      .filter(
        (item) =>
          !norm ||
          stripDiacritics(item.label).includes(norm) ||
          item.keywords.includes(norm)
      )
      .map((item) => ({
        id: `page-${item.section}`,
        group: 'pages',
        title: item.label,
        subtitle: item.href,
        href: item.href,
        icon: item.icon,
      }));

    if (trimmed.length < 2) return matchedPages;

    const bookingItems: PaletteOption[] = bookings.map((b) => ({
      id: `booking-${b.id}`,
      group: 'bookings',
      title: `${b.bookingCode} · ${b.customerName}`,
      subtitle: `${b.routeName} · ${formatVnd(b.totalAmount)}`,
      badge: bookingMark(b.status).label,
      href: `/bookings?q=${encodeURIComponent(b.bookingCode)}`,
      icon: Ticket,
    }));

    const routeItems: PaletteOption[] = routes.map((r) => ({
      id: `route-${r.id}`,
      group: 'routes',
      title: r.name,
      subtitle: `${r.origin} → ${r.destination} · ${formatVnd(r.price)}`,
      href: `/routes?q=${encodeURIComponent(r.name)}`,
      icon: Route,
    }));

    const userItems: PaletteOption[] = users.map((u) => ({
      id: `user-${u.id}`,
      group: 'users',
      title: u.name,
      subtitle: u.phone ? `${u.email} · ${u.phone}` : u.email,
      href: `/users?q=${encodeURIComponent(u.email)}`,
      icon: Users,
    }));

    const shortcuts: PaletteOption[] = [
      {
        id: 'shortcut-booking',
        group: 'shortcuts',
        title: `Tra cứu đơn đặt vé "${trimmed}"`,
        subtitle: 'Mở danh sách Đơn đặt vé với từ khóa này',
        href: `/bookings?q=${encodeURIComponent(trimmed)}`,
        icon: Ticket,
      },
      {
        id: 'shortcut-payment',
        group: 'shortcuts',
        title: `Tra cứu giao dịch "${trimmed}"`,
        subtitle: 'Mở danh sách Thanh toán theo mã booking',
        href: `/payments?q=${encodeURIComponent(trimmed)}`,
        icon: CreditCard,
      },
    ];

    return [...bookingItems, ...routeItems, ...userItems, ...matchedPages, ...shortcuts];
  }, [allowedNav, bookings, query, routes, users]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, options.length]);

  const handleSelect = (option: PaletteOption) => {
    onClose();
    notifyCommandNavigation(option.href);
    router.push(option.href);
  };

  if (!open) return null;

  const groupLabels: Record<PaletteOption['group'], string> = {
    bookings: 'Đơn đặt vé khớp',
    routes: 'Tuyến xe khớp',
    users: 'Người dùng khớp',
    pages: 'Trang quản trị',
    shortcuts: 'Tra cứu nhanh',
  };

  const renderedGroups = (['bookings', 'routes', 'users', 'pages', 'shortcuts'] as const).filter(
    (g) => options.some((opt) => opt.group === g)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Thanh tìm kiếm lệnh nhanh"
    >
      <button
        type="button"
        aria-label="Đóng thanh tìm kiếm nhanh"
        onClick={onClose}
        className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-[20px] border border-border/70 bg-sheet shadow-[0_24px_64px_-12px_rgba(15,23,42,0.22)]">
        <div className="flex items-center gap-3 border-b border-rule px-4 py-3.5">
          {searching ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (options.length ? (prev + 1) % options.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  options.length ? (prev - 1 + options.length) % options.length : 0
                );
              } else if (e.key === 'Enter' && options[activeIndex]) {
                e.preventDefault();
                handleSelect(options[activeIndex]!);
              }
            }}
            placeholder="Nhập tên trang, mã vé VXV…, tên tuyến hoặc SĐT…"
            aria-label="Tìm nhanh trang quản lý, mã vé, tuyến xe hoặc người dùng"
            className="h-7 min-w-0 flex-1 bg-transparent text-[14px] font-medium text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-active hover:text-accent-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2.5">
          {renderedGroups.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13px] text-muted">
              Không tìm thấy trang hoặc dữ liệu phù hợp.
            </p>
          ) : (
            renderedGroups.map((group) => {
              const groupOptions = options.filter((opt) => opt.group === group);
              return (
                <div key={group} className="mb-2.5 last:mb-0">
                  <p className="px-3 pb-1.5 pt-1.5 text-[11px] font-bold uppercase tracking-wider text-subtle">
                    {groupLabels[group]}
                  </p>
                  <ul role="listbox" className="space-y-0.5">
                    {groupOptions.map((opt) => {
                      const flatIndex = options.indexOf(opt);
                      const isActive = flatIndex === activeIndex;
                      const Icon = opt.icon;
                      return (
                        <li key={opt.id} role="option" aria-selected={isActive}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveIndex(flatIndex)}
                            onClick={() => handleSelect(opt)}
                            className={clsx(
                              'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-100',
                              isActive
                                ? 'bg-active text-ink ring-1 ring-accent/25'
                                : 'text-ink hover:bg-raised'
                            )}
                          >
                            <span
                              className={clsx(
                                'grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors',
                                isActive ? 'bg-sheet text-accent shadow-xs' : 'bg-raised text-muted'
                              )}
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13.5px] font-bold">
                                {opt.title}
                              </span>
                              {opt.subtitle ? (
                                <span className="block truncate text-[12px] text-muted">
                                  {opt.subtitle}
                                </span>
                              ) : null}
                            </span>
                            {opt.badge ? (
                              <span
                                className={clsx(
                                  'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                                  isActive ? 'bg-sheet text-accent-ink' : 'bg-raised text-muted'
                                )}
                              >
                                {opt.badge}
                              </span>
                            ) : null}
                            <ArrowRight
                              className={clsx(
                                'h-3.5 w-3.5 shrink-0 transition-colors',
                                isActive ? 'text-accent' : 'text-subtle'
                              )}
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule bg-raised/70 px-4 py-2.5 text-[11.5px] text-muted">
          <div className="flex items-center gap-3">
            <span>↑↓ Di chuyển</span>
            <span>Enter Mở</span>
            <span>Esc Đóng</span>
          </div>
          {lookupError ? (
            <span className="font-semibold text-warning">Một số kết quả tra cứu trực tiếp tạm không khả dụng</span>
          ) : (
            <span>Hỗ trợ tra cứu mã vé VXV, tuyến xe, SĐT</span>
          )}
        </div>
      </div>
    </div>
  );
}
