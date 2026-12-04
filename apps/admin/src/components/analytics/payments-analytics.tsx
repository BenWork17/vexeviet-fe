'use client';

import { useMemo, useState } from 'react';
import { ErrorState } from '@/components/ui';
import { AnalyticsSection } from '@/components/analytics-section';
import {
  AreaLineChart,
  ChartCard,
  ChartToggle,
  DonutChart,
  SEMANTIC_COLORS,
  VerticalBarChart,
} from '@/components/charts';
import type { ApiFailure } from '@/lib/api';
import { aggregatePaymentsAnalytics } from '@/lib/analytics';
import type { AdminPayment, AdminPaymentSummary, PaymentStatus } from '@/lib/types';

export function PaymentsAnalyticsPanel({
  payments,
  summary,
  summaryDays,
  summaryLoading,
  summaryError,
  summaryStatus,
  onRetrySummary,
  listLoading,
  listError,
  listStatus,
  onRetryList,
  onSelectStatus,
}: {
  payments: AdminPayment[];
  summary?: AdminPaymentSummary;
  summaryDays: string;
  summaryLoading: boolean;
  summaryError: ApiFailure | null;
  summaryStatus: number | null;
  onRetrySummary: () => void;
  listLoading: boolean;
  listError: ApiFailure | null;
  listStatus: number | null;
  onRetryList: () => void;
  onSelectStatus: (status: PaymentStatus) => void;
}) {
  const [statusMetric, setStatusMetric] = useState<'amount' | 'count'>('amount');
  const analytics = useMemo(
    () => aggregatePaymentsAnalytics(payments, summary),
    [payments, summary]
  );

  const statusCardError = statusMetric === 'count' ? summaryError : listError;
  const statusCardHttpStatus = statusMetric === 'count' ? summaryStatus : listStatus;
  const statusCardRetry = statusMetric === 'count' ? onRetrySummary : onRetryList;

  // Provider chart uses summary first and falls back to loaded list rows; surface an error
  // whenever the primary summary fails and no fallback list data is available (or both failed).
  const providerError = summaryError && (listError || payments.length === 0) ? summaryError : null;

  return (
    <AnalyticsSection
      title="Phân tích dòng tiền & thanh toán"
      scopeLabel={`Tổng hợp ${summaryDays} ngày · mẫu ${payments.length} giao dịch gần nhất`}
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Thanh toán theo trạng thái"
          subtitle={
            statusMetric === 'amount'
              ? 'Tổng giá trị giao dịch theo trạng thái (nhấn cột để lọc).'
              : `Số lượng giao dịch theo trạng thái trong ${summaryDays} ngày.`
          }
          loading={statusMetric === 'count' ? summaryLoading : listLoading}
          skeletonVariant="bars"
          action={
            <ChartToggle
              options={[
                { id: 'amount', label: 'Giá trị' },
                { id: 'count', label: 'Số GD' },
              ]}
              value={statusMetric}
              onChange={setStatusMetric}
              ariaLabel="Chỉ số trạng thái thanh toán"
            />
          }
        >
          {statusCardError ? (
            <ErrorState
              message={statusCardError.message}
              code={statusCardError.code}
              status={statusCardHttpStatus}
              onRetry={statusCardRetry}
            />
          ) : (
            <VerticalBarChart
              data={
                statusMetric === 'amount'
                  ? analytics.amountByStatusBars
                  : analytics.summaryStatusBars
              }
              series={[
                {
                  key: statusMetric === 'amount' ? 'amount' : 'count',
                  label: statusMetric === 'amount' ? 'Giá trị' : 'Số giao dịch',
                  color: SEMANTIC_COLORS.accent,
                },
              ]}
              valueFormat={statusMetric === 'amount' ? 'vnd' : 'number'}
              height={196}
              showTopValues
              onSelect={(datum) => {
                const candidate = datum.id as PaymentStatus | undefined;
                if (candidate) onSelectStatus(candidate);
              }}
              ariaLabel="Biểu đồ thanh toán theo trạng thái"
            />
          )}
        </ChartCard>

        <ChartCard
          title="Tỷ trọng phương thức thanh toán"
          subtitle={`Phân bố giao dịch theo cổng trong ${summaryDays} ngày.`}
          loading={summaryLoading && listLoading}
          skeletonVariant="donut"
        >
          {providerError ? (
            <ErrorState
              message={providerError.message}
              code={providerError.code}
              status={summaryStatus}
              onRetry={() => {
                onRetrySummary();
                if (listError) onRetryList();
              }}
            />
          ) : (
            <DonutChart
              data={analytics.providerSlices}
              centerLabel="Giao dịch"
              ariaLabel="Biểu đồ tỷ trọng cổng thanh toán"
            />
          )}
        </ChartCard>

        <ChartCard
          title="Xu hướng giá trị thanh toán"
          subtitle="Doanh thu hoàn tất và số lệnh giao dịch theo ngày."
          loading={listLoading}
          skeletonVariant="area"
        >
          {listError ? (
            <ErrorState
              message={listError.message}
              code={listError.code}
              status={listStatus}
              onRetry={onRetryList}
            />
          ) : (
            <AreaLineChart
              data={analytics.dailyPaymentTrend}
              valueFormat="vnd"
              seriesLabel="Đã hoàn tất"
              secondarySeriesLabel="Số giao dịch"
              color={SEMANTIC_COLORS.positive}
              secondaryColor={SEMANTIC_COLORS.info}
              height={196}
              ariaLabel="Biểu đồ xu hướng giá trị thanh toán theo ngày"
            />
          )}
        </ChartCard>
      </div>
    </AnalyticsSection>
  );
}
