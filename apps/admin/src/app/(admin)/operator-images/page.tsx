'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import type { OperatorImages, OperatorImageType } from '@vexeviet/types';
import { useAdminSession } from '@/components/session';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from '@/components/ui';
import { ChartCard, SEMANTIC_COLORS, SegmentedProgressBar } from '@/components/charts';
import {
  MAX_IMAGES_PER_TYPE,
  OperatorAvatarCard,
  OperatorGalleryCard,
} from '@/components/analytics/operator-media-cards';
import {
  ApiError,
  request,
  resolveMediaUrl,
  uploadFile,
  useApi,
  validateImageFile,
} from '@/lib/api';
import type { AdminOperator, ListResponse } from '@/lib/types';

type Envelope<T> = { success: true; data: T };

function errorText(err: unknown): string {
  if (err instanceof ApiError) return err.failure.message;
  if (err instanceof Error) return err.message;
  return 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

function OperatorImagesContent() {
  const { session, ready } = useAdminSession();
  const searchParams = useSearchParams();
  const initialOperatorId = searchParams.get('operatorId') ?? '';

  const isAdmin = session?.role === 'ADMIN';
  const [selectedOperatorId, setSelectedOperatorId] = useState(initialOperatorId);

  useEffect(() => {
    if (initialOperatorId) {
      setSelectedOperatorId(initialOperatorId);
    }
  }, [initialOperatorId]);

  const operatorsQuery = useApi<ListResponse<AdminOperator>>(
    ready && isAdmin ? '/routes/admin/operators' : null,
    { limit: 100, page: 1 }
  );
  const operators = operatorsQuery.data?.data ?? [];

  useEffect(() => {
    const first = operators[0];
    if (!isAdmin || selectedOperatorId || !first) return;
    setSelectedOperatorId(first.id);
  }, [isAdmin, selectedOperatorId, operators]);

  const effectiveOperatorId = isAdmin ? selectedOperatorId || undefined : undefined;
  const imagesPath =
    ready && (!isAdmin || effectiveOperatorId) ? '/users/operator/images' : null;

  const imagesQuery = useApi<Envelope<OperatorImages>>(
    imagesPath,
    effectiveOperatorId ? { operatorId: effectiveOperatorId } : undefined
  );

  const [images, setImages] = useState<OperatorImages | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null
  );

  useEffect(() => {
    if (imagesQuery.data?.data) {
      setImages(imagesQuery.data.data);
    } else if (imagesPath === null) {
      setImages(null);
    }
  }, [imagesQuery.data, imagesPath]);

  const opQuery = effectiveOperatorId ? { operatorId: effectiveOperatorId } : undefined;

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    const validation = validateImageFile(file);
    if (validation) {
      setFeedback({ type: 'error', message: validation });
      return;
    }
    setFeedback(null);
    setBusyKey('avatar');
    try {
      const res = await uploadFile<Envelope<OperatorImages>>(
        '/users/operator/avatar',
        file,
        'PUT',
        opQuery
      );
      setImages(res.data);
      setFeedback({ type: 'success', message: 'Đã cập nhật ảnh đại diện nhà xe.' });
    } catch (err) {
      setFeedback({ type: 'error', message: errorText(err) });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAvatarDelete = async () => {
    setFeedback(null);
    setBusyKey('avatar-delete');
    try {
      const res = await request<Envelope<OperatorImages>>('/users/operator/avatar', {
        method: 'DELETE',
        query: opQuery,
      });
      setImages(res.data);
      setFeedback({ type: 'success', message: 'Đã xoá ảnh đại diện nhà xe.' });
    } catch (err) {
      setFeedback({ type: 'error', message: errorText(err) });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddGalleryImage = async (type: OperatorImageType, file: File | undefined) => {
    if (!file) return;
    const validation = validateImageFile(file);
    if (validation) {
      setFeedback({ type: 'error', message: validation });
      return;
    }
    setFeedback(null);
    setBusyKey(`add-${type}`);
    try {
      const res = await uploadFile<Envelope<OperatorImages>>(
        `/users/operator/images/${type}`,
        file,
        'POST',
        opQuery
      );
      setImages(res.data);
      setFeedback({
        type: 'success',
        message: type === 'interior' ? 'Đã thêm ảnh nội thất xe.' : 'Đã thêm ảnh chụp xe.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: errorText(err) });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteGalleryImage = async (type: OperatorImageType, url: string) => {
    setFeedback(null);
    setBusyKey(`del-${type}-${url}`);
    try {
      const res = await request<Envelope<OperatorImages>>(`/users/operator/images/${type}`, {
        method: 'DELETE',
        query: { url, ...(opQuery ?? {}) },
      });
      setImages(res.data);
      setFeedback({ type: 'success', message: 'Đã xoá ảnh.' });
    } catch (err) {
      setFeedback({ type: 'error', message: errorText(err) });
    } finally {
      setBusyKey(null);
    }
  };

  const avatarUrl = resolveMediaUrl(images?.operatorAvatarUrl);
  const interiorImages = images?.interiorImages ?? [];
  const exteriorImages = images?.exteriorImages ?? [];
  const totalSlots = 1 + MAX_IMAGES_PER_TYPE * 2;
  const filledSlots = (avatarUrl ? 1 : 0) + interiorImages.length + exteriorImages.length;
  const completionPct = Math.round((filledSlots / totalSlots) * 100);

  return (
    <>
      <PageHeader
        title="Hình ảnh nhà xe"
        description="Quản lý ảnh đại diện nhà xe, ảnh nội thất xe và ảnh chụp xe hiển thị cho khách hàng."
        action={
          <Button
            tone="secondary"
            size="sm"
            onClick={() => {
              imagesQuery.reload();
              if (isAdmin) operatorsQuery.reload();
            }}
            isLoading={imagesQuery.loading}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Làm mới
          </Button>
        }
      />

      {isAdmin ? (
        <Card className="mt-5 mb-5 flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="min-w-[240px] flex-1">
            <label htmlFor="operator-picker" className="mb-1.5 block text-small font-semibold text-ink">
              Chọn nhà xe cần quản lý
            </label>
            <select
              id="operator-picker"
              value={selectedOperatorId}
              onChange={(e) => {
                setSelectedOperatorId(e.target.value);
                setFeedback(null);
              }}
              disabled={operatorsQuery.loading}
              className="h-9 w-full max-w-md rounded-control border border-control bg-sheet px-3 text-[13px] text-ink transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            >
              {operators.length === 0 ? (
                <option value="">
                  {operatorsQuery.loading ? 'Đang tải danh sách nhà xe…' : 'Không có nhà xe'}
                </option>
              ) : (
                operators.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name} ({op.contactEmail})
                  </option>
                ))
              )}
            </select>
          </div>
        </Card>
      ) : null}

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-5 mb-5 rounded-control border px-4 py-3 text-[13px] font-medium ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {!ready || imagesQuery.loading ? (
        <LoadingRows rows={4} />
      ) : imagesQuery.error ? (
        <ErrorState
          message={imagesQuery.error.message}
          code={imagesQuery.error.code}
          status={imagesQuery.status}
          details={imagesQuery.error.details}
          onRetry={imagesQuery.reload}
        />
      ) : isAdmin && !effectiveOperatorId ? (
        <EmptyState
          title="Chưa chọn nhà xe"
          description="Chọn một nhà xe ở phía trên để xem và cập nhật hình ảnh."
        />
      ) : (
        <div className="mt-5 space-y-6">
          <ChartCard
            title="Mức độ hoàn thiện hồ sơ hình ảnh"
            subtitle={`Đã tải lên ${filledSlots}/${totalSlots} vị trí ảnh (${completionPct}% dung lượng thư viện).`}
          >
            <SegmentedProgressBar
              items={[
                { id: 'avatar', label: 'Ảnh đại diện', value: avatarUrl ? 1 : 0, color: SEMANTIC_COLORS.accent },
                { id: 'interior', label: 'Ảnh nội thất', value: interiorImages.length, color: SEMANTIC_COLORS.info },
                { id: 'exterior', label: 'Ảnh ngoại thất', value: exteriorImages.length, color: SEMANTIC_COLORS.positive },
                { id: 'remaining', label: 'Vị trí còn trống', value: Math.max(0, totalSlots - filledSlots), color: '#d6d3d1' },
              ]}
              unit="ảnh"
            />
          </ChartCard>

          <OperatorAvatarCard
            avatarUrl={avatarUrl}
            busy={busyKey === 'avatar' || busyKey === 'avatar-delete'}
            onUpload={handleAvatarUpload}
            onDelete={handleAvatarDelete}
          />

          <OperatorGalleryCard
            title="Ảnh nội thất xe"
            description="Hiển thị không gian ghế/giường nằm, tiện nghi bên trong xe (tối đa 10 ảnh)."
            images={interiorImages}
            type="interior"
            busyKey={busyKey}
            onAdd={(file) => handleAddGalleryImage('interior', file)}
            onDelete={(url) => handleDeleteGalleryImage('interior', url)}
          />

          <OperatorGalleryCard
            title="Ảnh chụp xe (Ngoại thất)"
            description="Hình ảnh tổng quan bên ngoài xe khách, biển hiệu nhà xe (tối đa 10 ảnh)."
            images={exteriorImages}
            type="exterior"
            busyKey={busyKey}
            onAdd={(file) => handleAddGalleryImage('exterior', file)}
            onDelete={(url) => handleDeleteGalleryImage('exterior', url)}
          />
        </div>
      )}
    </>
  );
}

export default function OperatorImagesPage() {
  return (
    <Suspense fallback={<LoadingRows rows={4} />}>
      <OperatorImagesContent />
    </Suspense>
  );
}
