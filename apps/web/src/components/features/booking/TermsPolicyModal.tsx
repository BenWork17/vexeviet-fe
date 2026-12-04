'use client';

import React from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';
import { useModalFocus } from './useModalFocus';
import { SUPPORT_EMAIL, SUPPORT_HOTLINE } from './Ticket/ticket-utils';

export type TermsModalTab = 'terms' | 'privacy';

interface TermsPolicyModalProps {
  isOpen: boolean;
  initialTab?: TermsModalTab;
  onClose: () => void;
}

export function TermsPolicyModal({
  isOpen,
  initialTab = 'terms',
  onClose,
}: TermsPolicyModalProps) {
  const [activeTab, setActiveTab] = React.useState<TermsModalTab>(initialTab);
  const dialogRef = useModalFocus(isOpen, onClose);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div className="booking-modal-layer">
      <button
        type="button"
        className="booking-modal-backdrop"
        aria-label="Đóng điều khoản và chính sách"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-policy-modal-title"
        tabIndex={-1}
        className="booking-modal max-h-[85vh] !w-[min(100%,580px)] overflow-y-auto"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="terms-policy-modal-title" className="booking-modal-title">
              Điều khoản &amp; Chính sách VeXeViet
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Cập nhật áp dụng cho toàn bộ đơn đặt vé điện tử trên hệ thống VeXeViet.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted p-1"
          role="tablist"
          aria-label="Chọn nội dung chính sách"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'terms'}
            onClick={() => setActiveTab('terms')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              activeTab === 'terms'
                ? 'bg-card text-primary shadow-hn-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Điều khoản &amp; Hoàn hủy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'privacy'}
            onClick={() => setActiveTab('privacy')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              activeTab === 'privacy'
                ? 'bg-card text-primary shadow-hn-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Chính sách bảo mật
          </button>
        </div>

        {activeTab === 'terms' ? (
          <div className="space-y-4 text-sm leading-relaxed text-foreground">
            <div className="rounded-xl border border-border bg-background p-3.5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
                Timeline hoàn / hủy vé tiêu chuẩn
              </p>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-success-soft p-2.5 text-success-ink">
                  <p className="font-bold">Trước 24 giờ</p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold">Hoàn 100%</p>
                </div>
                <div className="rounded-lg bg-warning-soft p-2.5 text-warning-ink">
                  <p className="font-bold">12 – 24 giờ</p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold">Hoàn 50%</p>
                </div>
                <div className="rounded-lg bg-error-soft p-2.5 text-error-ink">
                  <p className="font-bold">Dưới 12 giờ</p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold">Không hoàn</p>
                </div>
              </div>
            </div>

            <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-muted-foreground">
              <li>
                Ghế được tạm giữ tối đa <strong className="text-foreground">15 phút</strong> trong quá trình điền thông tin và thanh toán. Quá hạn chưa thanh toán, hệ thống tự động giải phóng ghế.
              </li>
              <li>
                Hành khách vui lòng có mặt tại điểm đón trước giờ khởi hành tối thiểu <strong className="text-foreground">15–30 phút</strong> và xuất trình mã QR điện tử hoặc mã đặt vé.
              </li>
              <li>
                Mỗi hành khách được mang tối đa <strong className="text-foreground">20kg hành lý</strong> xách tay/ký gửi miễn phí theo quy định nhà xe.
              </li>
              <li>
                Các dịp Lễ, Tết có thể áp dụng chính sách hoàn hủy riêng của nhà xe, hiển thị rõ tại bước chi tiết tuyến.
              </li>
            </ul>
          </div>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <p>
              VeXeViet cam kết bảo vệ dữ liệu cá nhân của hành khách theo quy định pháp luật về bảo vệ dữ liệu cá nhân tại Việt Nam:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Thông tin họ tên, số điện thoại, email và CMND/CCCD (nếu cung cấp) chỉ phục vụ mục đích xác nhận vé điện tử, điều phối đón trả và hỗ trợ sự cố chuyến đi.
              </li>
              <li>
                VeXeViet <strong className="text-foreground">không lưu trữ</strong> thông tin thẻ ngân hàng hay mật khẩu tài khoản thanh toán của bạn.
              </li>
              <li>
                Liên kết chia sẻ hành trình an toàn (<code className="font-mono">/trip-share</code>) tự động ẩn toàn bộ SĐT, email, giá vé và giấy tờ tùy thân.
              </li>
              <li>
                Mọi yêu cầu tra soát hoặc xóa dữ liệu vui lòng liên hệ Hotline{' '}
                <strong className="text-foreground">{SUPPORT_HOTLINE}</strong> hoặc email{' '}
                <strong className="text-foreground">{SUPPORT_EMAIL}</strong>.
              </li>
            </ul>
          </div>
        )}

        <div className="booking-modal-actions mt-5">
          <button type="button" onClick={onClose} className="booking-modal-primary">
            Đã hiểu và đóng
          </button>
        </div>
      </div>
    </div>
  );
}
