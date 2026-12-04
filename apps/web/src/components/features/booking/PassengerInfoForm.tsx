'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAppSelector } from '@/lib/hooks/redux';
import { cn } from '@/lib/utils';
import { Input } from '@vexeviet/ui';
import { AlertCircle, Loader2, ReceiptText } from 'lucide-react';
import {
  joinVietnameseFullName,
  splitVietnameseFullName,
} from './passenger-utils';
import { TermsPolicyModal, type TermsModalTab } from './TermsPolicyModal';

export interface PassengerData {
  firstName: string;
  lastName: string;
  seatNumber: string;
  idNumber?: string;
  dateOfBirth?: string;
}

export interface PassengerInfo {
  fullName: string;
  phone: string;
  email: string;
  passengers: PassengerData[];
  acceptTerms: boolean;
  notes?: string;
  vatInvoice?: boolean;
  vatCompanyName?: string;
  vatTaxCode?: string;
  vatEmail?: string;
}

interface PassengerInfoFormProps {
  initialData?: Partial<PassengerInfo>;
  onSubmit: (data: PassengerInfo) => void;
  isSubmitting?: boolean;
  className?: string;
}

const passengerItemSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập họ và tên hành khách (tối thiểu 2 ký tự)'),
  seatNumber: z.string().min(1),
  idNumber: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[0-9]{9,12}$/.test(val),
      'CMND/CCCD phải gồm 9–12 chữ số'
    ),
  dateOfBirth: z.string().optional(),
});

const passengerInfoSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập họ tên (tối thiểu 2 ký tự)')
    .regex(/^[a-zA-ZÀ-ỹ\s]+$/, 'Họ tên chỉ được chứa chữ cái và khoảng trắng'),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => /^(0|\+84)[0-9]{9,10}$/.test(val.replace(/\s/g, '')),
      'Số điện thoại không hợp lệ (10–11 số, bắt đầu bằng 0 hoặc +84)'
    ),
  email: z.string().trim().email('Email không hợp lệ'),
  passengers: z.array(passengerItemSchema).min(1),
  notes: z.string().trim().max(350, 'Ghi chú tối đa 350 ký tự').optional(),
  vatInvoice: z.boolean().optional(),
  vatCompanyName: z.string().trim().max(150).optional(),
  vatTaxCode: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[0-9-]{10,14}$/.test(val),
      'Mã số thuế gồm 10–14 chữ số'
    ),
  vatEmail: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Email nhận hóa đơn không hợp lệ'
    ),
  acceptTerms: z.boolean().refine((val) => val === true, {
    message: 'Bạn cần đồng ý với điều khoản để tiếp tục',
  }),
});

type PassengerInfoFormValues = z.infer<typeof passengerInfoSchema>;

function getFirstErrorElementId(errors: FieldErrors<PassengerInfoFormValues>): string | null {
  if (errors.fullName) return 'contact-full-name';
  if (errors.phone) return 'contact-phone';
  if (errors.email) return 'contact-email';
  if (Array.isArray(errors.passengers)) {
    for (let i = 0; i < errors.passengers.length; i += 1) {
      const pErr = errors.passengers[i];
      if (!pErr) continue;
      if (pErr.fullName) return `passenger-${i}-full-name`;
      if (pErr.idNumber) return `passenger-${i}-id-number`;
      if (pErr.dateOfBirth) return `passenger-${i}-date-of-birth`;
    }
  }
  if (errors.vatTaxCode) return 'vat-tax-code';
  if (errors.vatEmail) return 'vat-email';
  if (errors.acceptTerms) return 'accept-terms';
  return null;
}

export function PassengerInfoForm({
  initialData,
  onSubmit,
  isSubmitting = false,
  className,
}: PassengerInfoFormProps) {
  const booking = useAppSelector((state) => state.booking);
  const seatLabels = booking.heldSeats.length > 0 ? booking.heldSeats : booking.selectedSeats;
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  const initialSameAsContact = useMemo(() => {
    const contactName = (initialData?.fullName || '').trim();
    const firstSeat = seatLabels[0];
    const savedFirst =
      initialData?.passengers?.find((p) => p.seatNumber === firstSeat) ||
      initialData?.passengers?.[0];
    if (!savedFirst) return true;
    const savedName = joinVietnameseFullName(savedFirst.lastName, savedFirst.firstName);
    if (!savedName) return true;
    return !contactName || savedName.toLowerCase() === contactName.toLowerCase();
  }, [initialData, seatLabels]);

  const [sameAsContact, setSameAsContact] = useState(initialSameAsContact);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [termsModalTab, setTermsModalTab] = useState<TermsModalTab>('terms');

  const defaultValues = useMemo<PassengerInfoFormValues>(() => {
    const contactName = (initialData?.fullName || '').trim();

    return {
      fullName: contactName,
      phone: initialData?.phone || '',
      email: initialData?.email || '',
      notes: initialData?.notes || '',
      vatInvoice: Boolean(initialData?.vatInvoice),
      vatCompanyName: initialData?.vatCompanyName || '',
      vatTaxCode: initialData?.vatTaxCode || '',
      vatEmail: initialData?.vatEmail || '',
      acceptTerms: Boolean(initialData?.acceptTerms),
      passengers: seatLabels.map((seat, index) => {
        const saved =
          initialData?.passengers?.find((p) => p.seatNumber === seat) ||
          initialData?.passengers?.[index];
        if (saved) {
          const joined = joinVietnameseFullName(saved.lastName, saved.firstName);
          return {
            fullName: joined || (index === 0 ? contactName : ''),
            seatNumber: seat,
            idNumber: saved.idNumber || '',
            dateOfBirth: saved.dateOfBirth || '',
          };
        }
        return {
          fullName: index === 0 ? contactName : '',
          seatNumber: seat,
          idNumber: '',
          dateOfBirth: '',
        };
      }),
    };
  }, [initialData, seatLabels]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<PassengerInfoFormValues>({
    resolver: zodResolver(passengerInfoSchema),
    defaultValues,
    mode: 'onBlur',
    reValidateMode: 'onChange',
    shouldFocusError: true,
  });

  const { fields } = useFieldArray({
    control,
    name: 'passengers',
  });

  const watchedContactName = watch('fullName');
  const watchedVatInvoice = watch('vatInvoice');

  // Sync if seatLabels or initialData hydrates asynchronously after mount
  useEffect(() => {
    if (fields.length === 0 && seatLabels.length > 0) {
      reset(defaultValues);
    }
  }, [fields.length, seatLabels.length, defaultValues, reset]);

  // Populate blank untouched contact fields if auth profile resolves after initial render
  useEffect(() => {
    if (initialData?.fullName && !dirtyFields.fullName && !watch('fullName')) {
      setValue('fullName', initialData.fullName);
    }
    if (initialData?.phone && !dirtyFields.phone && !watch('phone')) {
      setValue('phone', initialData.phone);
    }
    if (initialData?.email && !dirtyFields.email && !watch('email')) {
      setValue('email', initialData.email);
    }
  }, [
    initialData?.fullName,
    initialData?.phone,
    initialData?.email,
    dirtyFields.fullName,
    dirtyFields.phone,
    dirtyFields.email,
    setValue,
    watch,
  ]);

  // Keep passenger 1 synced with contact name while "Tôi là hành khách ghế [X]" is enabled
  useEffect(() => {
    if (sameAsContact && fields.length > 0) {
      setValue('passengers.0.fullName', watchedContactName || '', {
        shouldValidate: Boolean(watchedContactName && watchedContactName.trim().length >= 2),
      });
    }
  }, [sameAsContact, watchedContactName, fields.length, setValue]);

  const handleValidSubmit = (data: PassengerInfoFormValues) => {
    onSubmit({
      fullName: data.fullName.trim(),
      phone: data.phone.trim(),
      email: data.email.trim(),
      passengers: data.passengers.map((p) => {
        const { lastName, firstName } = splitVietnameseFullName(p.fullName);
        return {
          firstName: firstName || p.fullName.trim(),
          lastName,
          seatNumber: p.seatNumber,
          idNumber: p.idNumber?.trim() || undefined,
          dateOfBirth: p.dateOfBirth || undefined,
        };
      }),
      acceptTerms: data.acceptTerms,
      notes: data.notes?.trim() || undefined,
      vatInvoice: Boolean(data.vatInvoice),
      vatCompanyName: data.vatInvoice ? data.vatCompanyName?.trim() || undefined : undefined,
      vatTaxCode: data.vatInvoice ? data.vatTaxCode?.trim() || undefined : undefined,
      vatEmail: data.vatInvoice ? data.vatEmail?.trim() || undefined : undefined,
    });
  };

  const handleInvalidSubmit = (formErrors: FieldErrors<PassengerInfoFormValues>) => {
    const firstId = getFirstErrorElementId(formErrors);
    if (!firstId) return;
    const element = document.getElementById(firstId);
    if (!element) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    element.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    element.focus({ preventScroll: true });
  };

  const fullNameError = errors.fullName?.message || '';
  const phoneError = errors.phone?.message || '';
  const emailError = errors.email?.message || '';
  const termsError = errors.acceptTerms?.message || '';

  return (
    <>
      <form
        onSubmit={handleSubmit(handleValidSubmit, handleInvalidSubmit)}
        className={cn('booking-form', className)}
        noValidate
      >
        <section className="booking-form-section" aria-labelledby="contact-info-title">
          <div>
            <h3 id="contact-info-title" className="booking-section-title">
              Thông tin liên hệ nhận vé
            </h3>
            <p className="booking-section-hint">
              Vé điện tử QR và thông báo lịch chạy sẽ gửi trực tiếp qua SĐT và Email này.
            </p>
          </div>

          <div className="booking-field">
            <label htmlFor="contact-full-name" className="booking-field-label">
              Họ và tên <span aria-hidden="true">*</span>
            </label>
            <Input
              id="contact-full-name"
              type="text"
              autoComplete="name"
              placeholder="Nguyễn Văn An"
              disabled={isSubmitting}
              aria-invalid={Boolean(fullNameError)}
              aria-describedby={fullNameError ? 'contact-full-name-error' : undefined}
              className={cn('booking-input', fullNameError && 'booking-input--invalid')}
              {...register('fullName')}
            />
            {fullNameError ? (
              <p id="contact-full-name-error" className="booking-field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {fullNameError}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="booking-field">
              <label htmlFor="contact-phone" className="booking-field-label">
                Số điện thoại <span aria-hidden="true">*</span>
              </label>
              <Input
                id="contact-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0912345678"
                disabled={isSubmitting}
                aria-invalid={Boolean(phoneError)}
                aria-describedby={phoneError ? 'contact-phone-error' : undefined}
                className={cn('booking-input', phoneError && 'booking-input--invalid')}
                {...register('phone')}
              />
              {phoneError ? (
                <p id="contact-phone-error" className="booking-field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  {phoneError}
                </p>
              ) : null}
            </div>

            <div className="booking-field">
              <label htmlFor="contact-email" className="booking-field-label">
                Email <span aria-hidden="true">*</span>
              </label>
              <Input
                id="contact-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="example@email.com"
                disabled={isSubmitting}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'contact-email-error' : undefined}
                className={cn('booking-input', emailError && 'booking-input--invalid')}
                {...register('email')}
              />
              {emailError ? (
                <p id="contact-email-error" className="booking-field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  {emailError}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <section className="booking-form-section" aria-labelledby="passenger-info-title">
          <div>
            <h3 id="passenger-info-title" className="booking-section-title">
              Thông tin hành khách ({fields.length} người)
            </h3>
            <p className="booking-section-hint">
              Nhập họ và tên khớp với giấy tờ tùy thân (hệ thống tự tách chuẩn Họ &amp; Tên).
            </p>
          </div>

          {fields.map((passengerField, index) => {
            const fullNameId = `passenger-${index}-full-name`;
            const idNumberId = `passenger-${index}-id-number`;
            const dateOfBirthId = `passenger-${index}-date-of-birth`;
            const passengerErrors = errors.passengers?.[index];
            const passengerNameError = passengerErrors?.fullName?.message || '';
            const idNumberError = passengerErrors?.idNumber?.message || '';

            return (
              <div key={passengerField.id} className="booking-passenger-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="booking-passenger-head">
                    Hành khách {index + 1}
                    <span className="booking-passenger-seat">Ghế {passengerField.seatNumber}</span>
                  </h4>

                  {index === 0 ? (
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-primary">
                      <input
                        type="checkbox"
                        checked={sameAsContact}
                        onChange={(event) => {
                          const nextChecked = event.target.checked;
                          setSameAsContact(nextChecked);
                          if (nextChecked) {
                            setValue('passengers.0.fullName', watchedContactName || '', {
                              shouldValidate: true,
                            });
                          }
                        }}
                        disabled={isSubmitting}
                        className="h-4 w-4 rounded accent-primary"
                      />
                      <span>Tôi là hành khách ghế {passengerField.seatNumber}</span>
                    </label>
                  ) : null}
                </div>

                <input type="hidden" {...register(`passengers.${index}.seatNumber`)} />

                <div className="booking-field">
                  <label htmlFor={fullNameId} className="booking-field-label">
                    Họ và tên hành khách <span aria-hidden="true">*</span>
                  </label>
                  <Input
                    id={fullNameId}
                    type="text"
                    autoComplete={index === 0 ? 'name' : 'off'}
                    placeholder="Nguyễn Văn An"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(passengerNameError)}
                    aria-describedby={passengerNameError ? `${fullNameId}-error` : undefined}
                    className={cn('booking-input', passengerNameError && 'booking-input--invalid')}
                    {...register(`passengers.${index}.fullName`, {
                      onChange: () => {
                        if (index === 0 && sameAsContact) {
                          setSameAsContact(false);
                        }
                      },
                    })}
                  />
                  {passengerNameError ? (
                    <p id={`${fullNameId}-error`} className="booking-field-error">
                      <AlertCircle size={14} aria-hidden="true" />
                      {passengerNameError}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="booking-field">
                    <label htmlFor={idNumberId} className="booking-field-label">
                      CMND/CCCD <span>(tùy chọn)</span>
                    </label>
                    <Input
                      id={idNumberId}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="079123456789"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(idNumberError)}
                      aria-describedby={idNumberError ? `${idNumberId}-error` : undefined}
                      className={cn('booking-input', idNumberError && 'booking-input--invalid')}
                      {...register(`passengers.${index}.idNumber`)}
                    />
                    {idNumberError ? (
                      <p id={`${idNumberId}-error`} className="booking-field-error">
                        <AlertCircle size={14} aria-hidden="true" />
                        {idNumberError}
                      </p>
                    ) : null}
                  </div>

                  <div className="booking-field">
                    <label htmlFor={dateOfBirthId} className="booking-field-label">
                      Ngày sinh <span>(tùy chọn)</span>
                    </label>
                    <Input
                      id={dateOfBirthId}
                      type="date"
                      max={todayIso}
                      disabled={isSubmitting}
                      className="booking-input"
                      {...register(`passengers.${index}.dateOfBirth`)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Notes & Optional VAT Invoice */}
        <section className="booking-form-section" aria-labelledby="booking-extra-title">
          <h3 id="booking-extra-title" className="booking-section-title">
            Ghi chú &amp; Hóa đơn VAT
          </h3>

          <div className="booking-field">
            <label htmlFor="booking-notes" className="booking-field-label">
              Ghi chú cho nhà xe <span>(tùy chọn)</span>
            </label>
            <textarea
              id="booking-notes"
              rows={2}
              maxLength={350}
              disabled={isSubmitting}
              placeholder="VD: Có 1 vali lớn, đón tại cổng chính, đi cùng trẻ nhỏ..."
              className="w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm font-medium text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              {...register('notes')}
            />
            {errors.notes?.message ? (
              <p className="booking-field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.notes.message}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-border bg-background p-3.5">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-foreground">
              <input
                type="checkbox"
                disabled={isSubmitting}
                className="h-4 w-4 rounded accent-primary"
                {...register('vatInvoice')}
              />
              <ReceiptText className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Yêu cầu xuất hóa đơn VAT điện tử</span>
            </label>

            {watchedVatInvoice ? (
              <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                <div className="booking-field sm:col-span-2">
                  <label htmlFor="vat-company" className="booking-field-label">
                    Tên công ty / Đơn vị
                  </label>
                  <Input
                    id="vat-company"
                    type="text"
                    placeholder="Công ty TNHH ABC"
                    disabled={isSubmitting}
                    className="booking-input"
                    {...register('vatCompanyName')}
                  />
                </div>
                <div className="booking-field">
                  <label htmlFor="vat-tax-code" className="booking-field-label">
                    Mã số thuế
                  </label>
                  <Input
                    id="vat-tax-code"
                    type="text"
                    placeholder="0312345678"
                    disabled={isSubmitting}
                    className={cn('booking-input', errors.vatTaxCode && 'booking-input--invalid')}
                    {...register('vatTaxCode')}
                  />
                  {errors.vatTaxCode?.message ? (
                    <p className="booking-field-error">{errors.vatTaxCode.message}</p>
                  ) : null}
                </div>
                <div className="booking-field">
                  <label htmlFor="vat-email" className="booking-field-label">
                    Email nhận hóa đơn
                  </label>
                  <Input
                    id="vat-email"
                    type="email"
                    placeholder="ketoan@congty.vn"
                    disabled={isSubmitting}
                    className={cn('booking-input', errors.vatEmail && 'booking-input--invalid')}
                    {...register('vatEmail')}
                  />
                  {errors.vatEmail?.message ? (
                    <p className="booking-field-error">{errors.vatEmail.message}</p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <div className="booking-checkbox-row">
          <div className="flex items-start gap-2.5">
            <input
              id="accept-terms"
              type="checkbox"
              disabled={isSubmitting}
              aria-invalid={Boolean(termsError)}
              aria-describedby={termsError ? 'accept-terms-error' : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
              {...register('acceptTerms')}
            />
            <p>
              <label htmlFor="accept-terms" className="cursor-pointer">
                Tôi đã đọc và đồng ý với{' '}
              </label>
              <button
                type="button"
                onClick={() => {
                  setTermsModalTab('terms');
                  setTermsModalOpen(true);
                }}
                className="font-bold text-primary underline underline-offset-2 hover:text-primary-deep"
              >
                điều khoản sử dụng &amp; chính sách hoàn hủy
              </button>{' '}
              và{' '}
              <button
                type="button"
                onClick={() => {
                  setTermsModalTab('privacy');
                  setTermsModalOpen(true);
                }}
                className="font-bold text-primary underline underline-offset-2 hover:text-primary-deep"
              >
                chính sách bảo mật
              </button>{' '}
              của VeXeViet.
            </p>
          </div>
          {termsError ? (
            <p id="accept-terms-error" className="booking-field-error">
              <AlertCircle size={14} aria-hidden="true" />
              {termsError}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="booking-action"
        >
          {isSubmitting ? (
            <span className="booking-form-progress inline-flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Đang lưu thông tin…
            </span>
          ) : (
            <span className="booking-form-submit">Tiếp tục thanh toán</span>
          )}
        </button>
      </form>

      <TermsPolicyModal
        isOpen={termsModalOpen}
        initialTab={termsModalTab}
        onClose={() => setTermsModalOpen(false)}
      />
    </>
  );
}

export default PassengerInfoForm;
