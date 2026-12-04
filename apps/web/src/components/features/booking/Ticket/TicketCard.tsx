'use client';

import React from 'react';
import QRCode from 'react-qr-code';
import type { Booking, Route } from '@vexeviet/types';
import type { BookingDetails } from '@/types/booking';
import {
  extractTicketViewModel,
  formatCurrencyVnd,
  SUPPORT_EMAIL,
  SUPPORT_HOTLINE,
} from './ticket-utils';

export interface TicketCardProps {
  booking: BookingDetails | Booking;
  routeDetail?: Route | null;
  qrRef?: React.Ref<HTMLDivElement>;
  onExpandQr?: () => void;
}

export function TicketCard({ booking, routeDetail, qrRef, onExpandQr }: TicketCardProps) {
  const vm = extractTicketViewModel(booking, routeDetail);

  const statusModifier =
    vm.statusTone === 'pending'
      ? ' is-pending'
      : vm.statusTone === 'cancelled'
        ? ' is-cancelled'
        : '';

  const hasArrivalInfo =
    vm.arrivalTimeText !== 'Đang cập nhật' || vm.arrivalDateText !== 'Đang cập nhật';
  const showPriceBreakdown =
    (vm.ticketPrice !== null && vm.ticketPrice > 0) &&
    ((vm.serviceFee !== null && vm.serviceFee > 0) ||
      (vm.discount !== null && vm.discount > 0));

  return (
    <article className="booking-ticket">
      <header className="booking-ticket-head">
        <div className="booking-ticket-brand-row">
          {vm.operatorLogoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={vm.operatorLogoUrl}
              alt={vm.operatorName}
              className="booking-ticket-logo"
            />
          ) : (
            <span className="booking-ticket-logo-fallback" aria-hidden="true">
              {vm.operatorInitials}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="booking-ticket-brand truncate">{vm.operatorName}</h2>
            <p className="booking-ticket-kind">
              Vé xe điện tử · {vm.busTypeLabel}
            </p>
          </div>
        </div>
        <span className={`booking-ticket-status${statusModifier}`}>{vm.statusLabel}</span>
      </header>

      <div className="booking-ticket-code-block">
        <p className="booking-ticket-code-label">Mã đặt vé</p>
        <p className="booking-ticket-code font-mono">{vm.bookingCode}</p>
      </div>

      <div className="booking-ticket-body">
        {/* Trip Information Section */}
        <section aria-labelledby="ticket-trip-info-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              id="ticket-trip-info-heading"
              className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
            >
              Thông tin chuyến đi
            </h3>
            {vm.durationText ? (
              <span className="rounded-md bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
                Thời gian di chuyển: {vm.durationText}
              </span>
            ) : null}
          </div>

          <div className="booking-ticket-route">
            <div className="booking-ticket-stop">
              <p className="booking-ticket-stop-label">Điểm đi</p>
              <p className="booking-ticket-stop-name">{vm.origin}</p>
              {vm.departureLocation ? (
                <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                  {vm.departureLocation}
                </p>
              ) : null}
              <p className="booking-ticket-field-label mt-1 font-mono">
                {vm.departureDateTimeText}
              </p>
            </div>
            <span className="booking-ticket-arrow" aria-hidden="true">
              →
            </span>
            <div className="booking-ticket-stop booking-ticket-stop--right">
              <p className="booking-ticket-stop-label">Điểm đến</p>
              <p className="booking-ticket-stop-name">{vm.destination}</p>
              {vm.arrivalLocation ? (
                <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                  {vm.arrivalLocation}
                </p>
              ) : null}
              {hasArrivalInfo ? (
                <p className="booking-ticket-field-label mt-1 font-mono">
                  Dự kiến: {vm.arrivalDateTimeText}
                </p>
              ) : null}
            </div>
          </div>

          <div className="booking-ticket-grid">
            <div className="booking-ticket-field">
              <p className="booking-ticket-field-label">Ngày khởi hành</p>
              <p className="booking-ticket-field-value">{vm.departureDateText}</p>
            </div>
            <div className="booking-ticket-field">
              <p className="booking-ticket-field-label">Giờ khởi hành</p>
              <p className="booking-ticket-field-value font-mono">
                {vm.departureTimeText}
                {vm.arrivalTimeText !== 'Đang cập nhật' ? ` → ${vm.arrivalTimeText}` : ''}
              </p>
            </div>
            <div className="booking-ticket-field">
              <p className="booking-ticket-field-label">Số ghế</p>
              <p className="booking-ticket-field-value">
                {vm.seats.length > 0 ? vm.seats.join(', ') : 'Đang cập nhật'}
              </p>
            </div>
            <div className="booking-ticket-field">
              <p className="booking-ticket-field-label">Loại xe</p>
              <p className="booking-ticket-field-value">{vm.busTypeLabel}</p>
            </div>
            {vm.licensePlate ? (
              <div className="booking-ticket-field">
                <p className="booking-ticket-field-label">Biển số xe</p>
                <p className="booking-ticket-field-value font-mono">{vm.licensePlate}</p>
              </div>
            ) : null}
            <div className="booking-ticket-field">
              <p className="booking-ticket-field-label">Số hành khách</p>
              <p className="booking-ticket-field-value">
                {vm.passengers.length || vm.seats.length || 1} người
              </p>
            </div>
          </div>

          {vm.pickupPoint || vm.dropoffPoint ? (
            <div className="booking-ticket-grid">
              {vm.pickupPoint ? (
                <div className="booking-ticket-field">
                  <p className="booking-ticket-field-label">Điểm đón</p>
                  <p className="booking-ticket-field-value">
                    {vm.pickupPoint.time ? `${vm.pickupPoint.time} · ` : ''}
                    {vm.pickupPoint.location}
                  </p>
                  {vm.pickupPoint.address ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {vm.pickupPoint.address}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {vm.dropoffPoint ? (
                <div className="booking-ticket-field">
                  <p className="booking-ticket-field-label">Điểm trả</p>
                  <p className="booking-ticket-field-value">
                    {vm.dropoffPoint.time ? `${vm.dropoffPoint.time} · ` : ''}
                    {vm.dropoffPoint.location}
                  </p>
                  {vm.dropoffPoint.address ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {vm.dropoffPoint.address}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Passengers Section (full list, never truncated) */}
        <section aria-labelledby="ticket-passengers-heading" className="space-y-2">
          <h3
            id="ticket-passengers-heading"
            className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
          >
            Danh sách hành khách ({vm.passengers.length || vm.seats.length || 1})
          </h3>
          {vm.passengers.length > 0 ? (
            <ul className="booking-passenger-list rounded-lg bg-background p-3">
              {vm.passengers.map((passenger, index) => (
                <li
                  key={`${passenger.seatNumber ?? 'p'}-${index}`}
                  className="border-b border-border/60 py-1.5 last:border-b-0 last:pb-0 first:pt-0"
                >
                  <span className="font-semibold text-foreground">{passenger.fullName}</span>
                  {passenger.seatNumber ? (
                    <strong className="rounded bg-accent px-2 py-0.5 font-mono text-xs text-accent-foreground">
                      Ghế {passenger.seatNumber}
                    </strong>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="booking-ticket-field">
              <p className="booking-ticket-field-value">
                {vm.seats.length > 0
                  ? `Ghế đã đặt: ${vm.seats.join(', ')}`
                  : 'Đang cập nhật thông tin hành khách'}
              </p>
            </div>
          )}
        </section>

        {/* Contact Section */}
        {vm.contactPhone || vm.contactEmail ? (
          <div className="booking-ticket-grid">
            {vm.contactPhone ? (
              <div className="booking-ticket-field">
                <p className="booking-ticket-field-label">Số điện thoại liên hệ</p>
                <p className="booking-ticket-field-value font-mono">{vm.contactPhone}</p>
              </div>
            ) : null}
            {vm.contactEmail ? (
              <div className="booking-ticket-field">
                <p className="booking-ticket-field-label">Email nhận vé</p>
                <p className="booking-ticket-field-value">{vm.contactEmail}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="booking-ticket-perforation" />

        {/* Pricing Section */}
        <div className="booking-ticket-total">
          <div>
            <p className="booking-ticket-total-label">Tổng thanh toán</p>
            {showPriceBreakdown ? (
              <p className="booking-ticket-field-label">
                Tiền vé: {formatCurrencyVnd(vm.ticketPrice!)}
                {vm.serviceFee && vm.serviceFee > 0
                  ? ` · Phí dịch vụ: ${formatCurrencyVnd(vm.serviceFee)}`
                  : ''}
                {vm.discount && vm.discount > 0
                  ? ` · Giảm giá: -${formatCurrencyVnd(vm.discount)}`
                  : ''}
              </p>
            ) : (
              <p className="booking-ticket-field-label">Đã bao gồm thuế và phí dịch vụ</p>
            )}
          </div>
          <p className="booking-ticket-total-amount font-mono">
            {formatCurrencyVnd(vm.totalAmount)}
          </p>
        </div>

        {/* QR Code Section */}
        {vm.statusTone === 'confirmed' ? (
          <div className="booking-ticket-qr">
            <p>Xuất trình mã QR này cho tài xế hoặc nhân viên nhà xe khi lên xe.</p>
            <div ref={qrRef} className="booking-ticket-qr-code">
              <QRCode value={vm.qrValue} size={148} level="M" />
            </div>
            <p className="booking-ticket-field-value font-mono">{vm.bookingCode}</p>
            {onExpandQr ? (
              <button
                type="button"
                onClick={onExpandQr}
                className="no-print mt-1 inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:border-primary hover:bg-accent"
              >
                Chạm để phóng to QR toàn màn hình
              </button>
            ) : null}
          </div>
        ) : vm.statusTone === 'pending' ? (
          <div className="booking-ticket-qr">
            <p>
              Đơn đặt vé đang chờ thanh toán. Mã QR lên xe sẽ có hiệu lực ngay sau khi thanh toán
              được xác nhận.
            </p>
            <p className="booking-ticket-field-value font-mono">{vm.bookingCode}</p>
          </div>
        ) : (
          <div className="booking-ticket-qr">
            <p>Vé này không còn hiệu lực sử dụng ({vm.statusLabel.toLowerCase()}).</p>
            <p className="booking-ticket-field-value font-mono">{vm.bookingCode}</p>
          </div>
        )}
      </div>

      <div className="booking-ticket-foot">
        {vm.createdAtText ? <p>Thời gian đặt vé: {vm.createdAtText}</p> : null}
        <p>
          Hotline: {SUPPORT_HOTLINE} | {SUPPORT_EMAIL}
        </p>
      </div>
    </article>
  );
}
