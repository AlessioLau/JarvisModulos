import { Currency } from '../types';

export const convertAmount = (
  amount: number,
  from: Currency,
  to: Currency,
  exchangeRate: number
): number => {
  if (from === to) return amount;
  const safeRate = exchangeRate > 0 ? exchangeRate : 1200;
  if (from === 'USD' && to === 'ARS') {
    return amount * safeRate;
  }
  // ARS -> USD
  return amount / safeRate;
};

export const formatMoney = (amount: number, currency: Currency, compact = false): string => {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (compact) {
    if (abs >= 1_000_000) {
      const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '');
      return `${sign}${currency === 'USD' ? 'US$' : '$'} ${val}M`;
    }
    if (abs >= 10_000 && currency === 'ARS') {
      const val = (abs / 1_000).toFixed(0);
      return `${sign}$ ${val}k`;
    }
  }

  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: currency === 'USD' && abs % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: currency === 'USD' ? 2 : 0
  }).format(abs);

  return currency === 'USD' ? `${sign}US$ ${formatted}` : `${sign}$ ${formatted}`;
};
