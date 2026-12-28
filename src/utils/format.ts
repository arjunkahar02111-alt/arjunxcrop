import type { CurrencyConfig } from '../data/siteConfig';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function convertPrice(priceInr: number, currency: CurrencyConfig): number {
  const raw = priceInr * currency.rateFromInr;
  if (currency.decimals === 0) {
    return Math.round(raw);
  }
  return Math.round(raw * 100) / 100;
}

export function formatPrice(priceInr: number, currency: CurrencyConfig): string {
  const value = convertPrice(priceInr, currency);
  const formatted = value.toLocaleString('en-US', {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  });
  return `${currency.symbol}${formatted}`;
}
