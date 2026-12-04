'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
  Ticket as TicketIcon,
} from 'lucide-react';
import { FadeIn } from '@/components/motion';
import { getSharedBooking, type SharedBookingInfo } from '@/lib/api/bookings';
import { parseApiError, type ParsedApiError } from '@/lib/api/client';
import { resolveMediaUrl } from '@/lib/api/media';
import { buildGoogleMapsUrl } from '@/components/features/booking/passenger-utils';
import {
  formatBookingStatus,
  formatBusTypeLabel,
  formatTicketDateTime,
  formatTripDuration,
  SUPPORT_HOTLINE,
  SUPPORT_HOTLINE_TEL,
} from '@/components/features/booking/Ticket/ticket-utils';

export default function TripSafetySharePage() {
  const params = useParams();
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token;
  const token = (rawToken ?? '').trim();

  const [trip, setTrip] = useState<SharedBookingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ParsedApiError | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSharedTrip() {
      if (!token) {
        setError({
          code: 'INVALID_SHARE_TOKEN',
          message: 'Liên kết chia sẻ hành trình không hợp lệ.',
          status: 400,
        });
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await getSharedBooking(token);
        if (!cancelled) {
          setTrip(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err));
          setTrip(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSharedTrip();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-[65vh] bg-background py-12" role="status" aria-live="polite">
        <div className="mx-auto max-w-2xl px-4 text-center">
          <Loader2
            className="mx-auto h-7 w-7 animate-spin text-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-muted-foreground">
            Đang tải thông tin hành trình được chia sẻ…
          </p>
        </div>
      </div>
    );
  }

  if (error || !trip) {
    const isExpired = error?.status === 410 || error?.code === 'SHARE_TOKEN_EXPIRED';
    return (
      <div className="min-h-[65vh] bg-background py-12">
        <div className="mx-auto max-w-lg px-4">
          <div className="rounded-2xl border border-border bg-card p-7 text-center shadow-hn-md">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-error-soft text-error-ink">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl text-foreground">
              {isExpired
                ? 'Liên kết chia sẻ đã hết hạn'
                : 'Liên kết chia sẻ không hợp lệ'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {isExpired
                ? 'Vì lý do bảo mật, liên kết theo dõi hành trình chỉ có hiệu lực trong thời gian chuyến đi diễn ra.'
                : error?.message || 'Không tìm thấy thông tin chuyến đi tương ứng với liên kết này.'}
            </p>
            {error?.requestId ? (
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                Mã tham chiếu: {error.requestId}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/booking/lookup"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary-deep"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Tra cứu vé
              </Link>
              <Link
                href="/"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground hover:bg-muted"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statusMeta = formatBookingStatus(trip.status);
  const durationText = formatTripDuration(
    trip.route.duration,
    trip.route.departureTime,
    trip.route.arrivalTime
  );
  const operatorLogo = resolveMediaUrl(trip.route.operator?.operatorAvatarUrl) || '';
  const operatorName = trip.route.operator?.name || 'VeXeViet Partner';
  const pickupLabel =
    trip.route.pickupPoint?.location ||
    trip.route.pickupPoint?.name ||
    trip.route.departureLocation ||
    trip.route.origin;
  const dropoffLabel =
    trip.route.dropoffPoint?.location ||
    trip.route.dropoffPoint?.name ||
    trip.route.arrivalLocation ||
    trip.route.destination;

  return (
    <FadeIn className="min-h-[calc(100vh-10rem)] bg-background py-10 lg:py-14">
      <div className="mx-auto max-w-2xl px-4">
        {/* Privacy & Safety Header */}
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-success/30 bg-success-soft p-4 text-success-ink">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="text-xs leading-relaxed">
            <p className="font-extrabold">Chia sẻ hành trình an toàn · VeXeViet</p>
            <p className="mt-0.5 opacity-90">
              Trang công khai giúp người thân theo dõi giờ xuất phát, nhà xe, biển số và điểm đón/trả.
              Toàn bộ thông tin nhạy cảm (SĐT, email, CCCD, giá vé) đã được ẩn tự động.
            </p>
          </div>
        </div>

        <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-hn-md">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-accent px-6 py-5">
            <div className="flex min-w-0 items-center gap-3">
              {operatorLogo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={operatorLogo}
                  alt={operatorName}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-hn-sm">
                  <Bus className="h-6 w-6" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Nhà xe đồng hành
                </p>
                <h1 className="truncate font-display text-xl text-foreground">
                  {operatorName}
                </h1>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                statusMeta.tone === 'confirmed'
                  ? 'bg-success-soft text-success-ink'
                  : statusMeta.tone === 'pending'
                    ? 'bg-warning-soft text-warning-ink'
                    : 'bg-error-soft text-error-ink'
              }`}
            >
              {statusMeta.tone === 'confirmed' ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {statusMeta.label}
            </span>
          </header>

          <div className="space-y-5 p-6">
            {/* Route Timeline */}
            <div className="rounded-xl border border-border bg-background p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <TicketIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Mã chuyến: <span className="font-mono text-foreground">{trip.bookingCode}</span>
                </span>
                {durationText ? (
                  <span className="rounded-md bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
                    {durationText}
                  </span>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">Điểm đi</p>
                  <p className="text-lg font-extrabold text-foreground">{trip.route.origin}</p>
                  {trip.route.departureLocation ? (
                    <p className="text-xs text-muted-foreground">{trip.route.departureLocation}</p>
                  ) : null}
                  <p className="mt-1 font-mono text-xs font-bold text-primary">
                    {formatTicketDateTime(trip.route.departureTime || trip.departureDate)}
                  </p>
                </div>

                <span
                  className="hidden text-xl font-bold text-primary sm:inline"
                  aria-hidden="true"
                >
                  →
                </span>

                <div className="sm:text-right">
                  <p className="text-xs font-semibold text-muted-foreground">Điểm đến</p>
                  <p className="text-lg font-extrabold text-foreground">{trip.route.destination}</p>
                  {trip.route.arrivalLocation ? (
                    <p className="text-xs text-muted-foreground">{trip.route.arrivalLocation}</p>
                  ) : null}
                  {trip.route.arrivalTime ? (
                    <p className="mt-1 font-mono text-xs font-semibold text-muted-foreground">
                      Dự kiến: {formatTicketDateTime(trip.route.arrivalTime)}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Bus & Seat Details */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs text-muted-foreground">Loại xe</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {formatBusTypeLabel(trip.route.busType)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs text-muted-foreground">Biển số xe</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  {trip.route.licensePlate || 'Đang cập nhật'}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs text-muted-foreground">Vị trí ghế ({trip.seatCount})</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  {trip.seats?.length ? trip.seats.join(', ') : `${trip.seatCount} ghế`}
                </p>
              </div>
            </div>

            {/* Pickup & Dropoff with Google Maps */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs font-semibold text-muted-foreground">Điểm đón</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {trip.route.pickupPoint?.time ? `${trip.route.pickupPoint.time} · ` : ''}
                  {pickupLabel}
                </p>
                {trip.route.pickupPoint?.address ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {trip.route.pickupPoint.address}
                  </p>
                ) : null}
                <a
                  href={buildGoogleMapsUrl(pickupLabel, trip.route.pickupPoint?.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Xem Google Maps
                  <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
                </a>
              </div>

              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs font-semibold text-muted-foreground">Điểm trả</p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {trip.route.dropoffPoint?.time ? `${trip.route.dropoffPoint.time} · ` : ''}
                  {dropoffLabel}
                </p>
                {trip.route.dropoffPoint?.address ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {trip.route.dropoffPoint.address}
                  </p>
                ) : null}
                <a
                  href={buildGoogleMapsUrl(dropoffLabel, trip.route.dropoffPoint?.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Xem Google Maps
                  <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/40 px-6 py-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Hiệu lực liên kết tới: {formatTicketDateTime(trip.expiresAt)}
            </span>
            <a
              href={`tel:${SUPPORT_HOTLINE_TEL}`}
              className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              Hotline 24/7: {SUPPORT_HOTLINE}
            </a>
          </footer>
        </article>
      </div>
    </FadeIn>
  );
}
