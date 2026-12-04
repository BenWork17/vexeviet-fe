'use client';

import { useEffect, useState } from 'react';
import { QrCode, Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/lib/hooks/useOnlineStatus';
import { useOfflineTickets } from '@/lib/hooks/useOfflineTickets';
import { cn } from '@/lib/utils';
import { OfflineTicketsModal } from './OfflineTicketsModal';

export function OfflineIndicator() {
  const { isOnline, wasOffline } = useOnlineStatus();
  const { tickets } = useOfflineTickets();
  const [showReconnected, setShowReconnected] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (wasOffline && isOnline) {
      setShowReconnected(true);
      const timer = setTimeout(() => setShowReconnected(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [wasOffline, isOnline]);

  const showBanner = !isOnline || showReconnected;
  if (!showBanner && !isModalOpen) return null;

  return (
    <>
      {showBanner && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            'pointer-events-auto flex w-full flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border px-4 py-3 shadow-hn-md',
            'text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none sm:text-sm',
            !isOnline ? 'bg-error-soft text-error-ink' : 'bg-success-soft text-success-ink'
          )}
        >
          {!isOnline ? (
            <>
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Bạn đang ngoại tuyến. Vẫn có thể xuất trình vé đã lưu trên máy.</span>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-bold text-background transition-opacity hover:opacity-90"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mở vé QR Offline ({tickets.length} vé)</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Đã kết nối mạng trở lại</span>
            </div>
          )}
        </div>
      )}

      <OfflineTicketsModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        tickets={tickets}
        isOffline={!isOnline}
      />
    </>
  );
}
