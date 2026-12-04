'use client';

import { useRef } from 'react';
import { Camera, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import type { OperatorImageType } from '@vexeviet/types';
import { Button, Card } from '@/components/ui';
import { ACCEPTED_IMAGE_TYPES, resolveMediaUrl } from '@/lib/api';

export const MAX_IMAGES_PER_TYPE = 10;
const ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(',');

export function OperatorAvatarCard({
  avatarUrl,
  busy,
  onUpload,
  onDelete,
}: {
  avatarUrl?: string;
  busy: boolean;
  onUpload: (file: File | undefined) => void;
  onDelete: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-rule bg-raised">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt="Ảnh đại diện nhà xe"
                className="h-full w-full object-cover"
              />
            ) : (
              <Camera className="h-6 w-6 text-muted" aria-hidden="true" />
            )}
            {busy ? (
              <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                <Loader2 className="h-5 w-5 animate-spin text-ink" />
              </span>
            ) : null}
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink">Ảnh đại diện nhà xe</h2>
            <p className="mt-0.5 text-small text-muted">
              Định dạng JPG, PNG hoặc WebP. Tối đa 5MB.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_ATTR}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              onUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Button
            tone="primary"
            isLoading={busy}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {avatarUrl ? 'Thay đổi ảnh' : 'Tải ảnh lên'}
          </Button>
          {avatarUrl ? (
            <Button tone="secondary" disabled={busy} onClick={onDelete}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xoá ảnh
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export function OperatorGalleryCard({
  title,
  description,
  images,
  type,
  busyKey,
  onAdd,
  onDelete,
}: {
  title: string;
  description: string;
  images: string[];
  type: OperatorImageType;
  busyKey: string | null;
  onAdd: (file: File | undefined) => void;
  onDelete: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isAdding = busyKey === `add-${type}`;
  const isFull = images.length >= MAX_IMAGES_PER_TYPE;

  return (
    <Card className="p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">
            {title}{' '}
            <span className="text-small font-normal text-muted">
              ({images.length}/{MAX_IMAGES_PER_TYPE})
            </span>
          </h2>
          <p className="mt-0.5 text-small text-muted">{description}</p>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_ATTR}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              onAdd(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Button
            tone="primary"
            isLoading={isAdding}
            disabled={isFull || busyKey !== null}
            onClick={() => inputRef.current?.click()}
            title={isFull ? 'Đã đạt giới hạn 10 ảnh' : undefined}
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            Thêm ảnh
          </Button>
        </div>
      </div>

      {images.length === 0 ? (
        <div className="rounded-control border border-dashed border-rule bg-raised py-10 text-center text-small text-muted">
          Chưa có ảnh nào. Nhấn &ldquo;Thêm ảnh&rdquo; để tải lên (JPG, PNG, WebP, tối đa 5MB).
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {images.map((rawUrl, index) => {
            const src = resolveMediaUrl(rawUrl);
            const isDeleting = busyKey === `del-${type}-${rawUrl}`;
            return (
              <div
                key={rawUrl}
                className="group relative aspect-[4/3] overflow-hidden rounded-control border border-rule bg-raised"
              >
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={src}
                    alt={`${title} ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : null}
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => onDelete(rawUrl)}
                  aria-label={`Xoá ảnh ${index + 1}`}
                  className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white opacity-90 transition-opacity hover:bg-red-600 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
                >
                  {isDeleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
