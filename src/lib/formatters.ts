export function formatIDR(amount: number): string {
  const isNeg = amount < 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
  return isNeg ? `(${formatted})` : formatted;
}

export function formatNumber(val: number, decimals = 0): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function pcsToDozenLabel(pcs: number): string {
  const dozens = Math.floor(Math.abs(pcs) / 12);
  const rem = Math.abs(pcs) % 12;
  const sign = pcs < 0 ? '-' : '';
  if (dozens === 0) return `${sign}${rem} pcs`;
  if (rem === 0) return `${sign}${dozens} lusin (${pcs} pcs)`;
  return `${sign}${dozens} lsn ${rem} pcs (${pcs} pcs)`;
}

export function toPcs(qty: number, unit: 'pcs' | 'lusin'): number {
  return unit === 'lusin' ? Math.round(qty * 12) : Math.round(qty);
}

export function formatDateID(isoDate: string): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function daysBetween(startIso: string, endIso: string): number {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  return Math.floor((e - s) / (1000 * 60 * 60 * 24));
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
