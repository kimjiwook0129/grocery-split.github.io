export const CURRENCIES = {
  CAD: { symbol: '$', decimals: 2 },
  USD: { symbol: '$', decimals: 2 },
  KRW: { symbol: '₩', decimals: 0 },
} as const;

export type Currency = keyof typeof CURRENCIES;

/** Reads text produced by cleanNumber. Unfinished input such as "-" or "." counts as zero. */
export const toNumber = (text: string): number => Number.parseFloat(text) || 0;

/** Whole cents (or won), so that sums are exact. */
export const toMinor = (text: string, currency: Currency): number =>
  Math.round(toNumber(text) * 10 ** CURRENCIES[currency].decimals) + 0;

export function formatMinor(minor: number, currency: Currency): string {
  const { symbol, decimals } = CURRENCIES[currency];
  const amount = (Math.abs(minor) / 10 ** decimals).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${Math.round(minor) < 0 ? '-' : ''}${symbol}${amount}`;
}

/** Keeps only what can be part of a number, so a field never holds unreadable text. */
export function cleanNumber(
  text: string,
  { decimals, negative = false }: { decimals: number; negative?: boolean },
): string {
  const sign = negative && text.trimStart().startsWith('-') ? '-' : '';
  let digits = text.replace(/[^\d.,]/g, '');
  // Some keypads only offer a comma as the decimal key: read "1,5" as 1.5 but "1,299" as 1299.
  if (decimals > 0 && !digits.includes('.')) {
    digits = digits.replace(new RegExp(`,(\\d{0,${Math.min(decimals, 2)}})$`), '.$1');
  }
  const [whole, ...fraction] = digits.replaceAll(',', '').split('.');
  if (decimals === 0 || fraction.length === 0) return sign + whole;
  return `${sign}${whole}.${fraction.join('').slice(0, decimals)}`;
}

/** Where the caret belongs once `text` has been cleaned: behind the same digits as before. */
export function cleanCaret(text: string, caret: number, cleaned: string): number {
  const before = text.slice(0, caret);
  const digits = before.replace(/\D/g, '').length;
  let position = 0;
  for (let seen = 0; seen < digits && position < cleaned.length; position++) {
    if (cleaned[position] >= '0') seen++;
  }
  // Also stay behind a sign or decimal point that follows the last digit.
  if (/[-.,]\D*$/.test(before) && /[-.]/.test(cleaned[position] ?? '')) position++;
  return position;
}
