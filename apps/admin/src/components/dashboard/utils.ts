/** Shared pure formatting and date helpers for Horizon dashboard widgets. */

export function normalizeDayLabel(raw: string): string {
  const trimmed = raw.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}`;
  }
  const dmMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?$/);
  if (dmMatch) {
    return `${dmMatch[1]!.padStart(2, '0')}/${dmMatch[2]!.padStart(2, '0')}`;
  }
  return trimmed;
}

export function toIsoDayKey(raw: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const isoPrefix = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoPrefix) {
    return `${isoPrefix[1]}-${isoPrefix[2]}-${isoPrefix[3]}`;
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatIsoDayVi(isoDay: string): string {
  const [year, month, day] = isoDay.split('-');
  if (!year || !month || !day) return isoDay;
  return `${day}/${month}/${year}`;
}

export function formatDeltaLabel(delta: number): string {
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toFixed(1).replace(/\.0$/, '').replace('.', ',')}%`;
}
