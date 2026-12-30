import type { CurrencyCode, ExchangeRate } from '../types/finance';

export const CURRENCIES: {
  code: CurrencyCode;
  label: string;
  symbol: string;
  decimals: number;
}[] = [
  { code: 'KES', label: 'Kenyan Shilling', symbol: 'KSh', decimals: 0 },
  { code: 'USD', label: 'US Dollar', symbol: '$', decimals: 2 },
  { code: 'EUR', label: 'Euro', symbol: '€', decimals: 2 },
  { code: 'GBP', label: 'British Pound', symbol: '£', decimals: 2 },
  { code: 'UGX', label: 'Ugandan Shilling', symbol: 'USh', decimals: 0 },
  { code: 'TZS', label: 'Tanzanian Shilling', symbol: 'TSh', decimals: 0 },
];

// Explicit baseline rates anchored to 1 USD (source + date preserved).
// Users can override or store historical rates in Settings -> Exchange Rates.
export const BASELINE_USD_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  KES: 129.0,
  EUR: 0.92,
  GBP: 0.79,
  UGX: 3720.0,
  TZS: 2680.0,
};

export const BASELINE_RATE_SOURCE = 'Baseline Reference Rate';
export const BASELINE_RATE_DATE = '2026-12-01';

export function getCurrencyMeta(code: CurrencyCode) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; hideValue?: boolean; showSign?: boolean }
): string {
  if (options?.hideValue) {
    return `${getCurrencyMeta(currency).symbol} ••••••`;
  }
  const meta = getCurrencyMeta(currency);
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const sign = amount < 0 ? '-' : options?.showSign && amount > 0 ? '+' : '';

  if (options?.compact && abs >= 1_000_000) {
    return `${sign}${meta.symbol} ${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (options?.compact && abs >= 100_000) {
    return `${sign}${meta.symbol} ${(abs / 1_000).toFixed(0)}K`;
  }

  const formatted = new Intl.NumberFormat('en-KE', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(abs);

  return `${sign}${meta.symbol} ${formatted}`;
}

export interface ConversionResult {
  convertedAmount: number;
  rate: number;
  source: string;
  effectiveDate: string;
}

export function convertAmount(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  customRates: ExchangeRate[] = []
): ConversionResult {
  if (from === to) {
    return {
      convertedAmount: amount,
      rate: 1,
      source: 'Identity (Same Currency)',
      effectiveDate: new Date().toISOString().slice(0, 10),
    };
  }

  // Prefer direct user-configured rate
  const direct = customRates.find((r) => r.fromCurrency === from && r.toCurrency === to);
  if (direct && direct.rate > 0) {
    return {
      convertedAmount: Number((amount * direct.rate).toFixed(getCurrencyMeta(to).decimals)),
      rate: direct.rate,
      source: direct.source,
      effectiveDate: direct.effectiveDate,
    };
  }

  // Check inverse user-configured rate
  const inverse = customRates.find((r) => r.fromCurrency === to && r.toCurrency === from);
  if (inverse && inverse.rate > 0) {
    const rate = 1 / inverse.rate;
    return {
      convertedAmount: Number((amount * rate).toFixed(getCurrencyMeta(to).decimals)),
      rate: Number(rate.toFixed(6)),
      source: `${inverse.source} (Inverse)`,
      effectiveDate: inverse.effectiveDate,
    };
  }

  // Fall back to explicit USD-pivoted baseline rate with source attribution
  const fromPerUsd = BASELINE_USD_RATES[from];
  const toPerUsd = BASELINE_USD_RATES[to];
  const rate = toPerUsd / fromPerUsd;

  return {
    convertedAmount: Number((amount * rate).toFixed(getCurrencyMeta(to).decimals)),
    rate: Number(rate.toFixed(6)),
    source: BASELINE_RATE_SOURCE,
    effectiveDate: BASELINE_RATE_DATE,
  };
}

export function generateSafeId(prefix = 'rec'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic lightweight fallback checksum if SubtleCrypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'No date';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
