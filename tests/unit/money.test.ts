import { describe, expect, it } from 'vitest';
import { cleanCaret, cleanNumber, formatMinor, toMinor, toNumber } from '@/lib/money';

describe('cleanNumber', () => {
  it.each([
    ['12.99', '12.99'],
    ['12.999', '12.99'],
    ['$1,299.00', '1299.00'],
    ['1,299', '1299'],
    ['12,5', '12.5'],
    ['12,', '12.'],
    ['1.2.3', '1.23'],
    ['abc', ''],
    ['.', '.'],
    ['.5', '.5'],
    ['-5', '5'],
  ])('reads %j as %j with two decimals', (text, expected) => {
    expect(cleanNumber(text, { decimals: 2 })).toBe(expected);
  });

  it('keeps a leading minus only where negatives are allowed', () => {
    expect(cleanNumber('-5.25', { decimals: 2, negative: true })).toBe('-5.25');
    expect(cleanNumber('5-', { decimals: 2, negative: true })).toBe('5');
    expect(cleanNumber('-', { decimals: 2, negative: true })).toBe('-');
  });

  it('drops decimals for won and treats commas as separators', () => {
    expect(cleanNumber('12,900', { decimals: 0 })).toBe('12900');
    expect(cleanNumber('12,9', { decimals: 0 })).toBe('129');
    expect(cleanNumber('12.99', { decimals: 0 })).toBe('12');
  });
});

describe('cleanCaret', () => {
  /** Text is written with | as the caret. */
  const clean = (text: string) => {
    const raw = text.replace('|', '');
    const cleaned = cleanNumber(raw, { decimals: 2, negative: true });
    const caret = cleanCaret(raw, text.indexOf('|'), cleaned);
    return `${cleaned.slice(0, caret)}|${cleaned.slice(caret)}`;
  };

  it.each([
    ['12x|50', '12|50'],
    ['1.|2.5', '1.|25'],
    ['1,|299', '1|299'],
    ['1,|5', '1.|5'],
    ['12.9|34', '12.9|3'],
    ['-|-5', '-|5'],
    ['-x|5', '-|5'],
    ['x|-5', '|5'],
    ['$1,299.00|', '1299.00|'],
  ])('%s → %s', (text, expected) => {
    expect(clean(text)).toBe(expected);
  });
});

describe('toNumber and toMinor', () => {
  it('counts unfinished input as zero', () => {
    for (const text of ['', '-', '.', '-.']) expect(toNumber(text)).toBe(0);
  });

  it('converts to exact minor units', () => {
    expect(toMinor('1.15', 'CAD')).toBe(115);
    expect(toMinor('-4.35', 'CAD')).toBe(-435);
    expect(toMinor('12900', 'KRW')).toBe(12_900);
    expect(Object.is(toMinor('-0', 'CAD'), 0)).toBe(true);
  });
});

describe('formatMinor', () => {
  it('writes amounts in the currency’s own precision', () => {
    expect(formatMinor(123_456, 'CAD')).toBe('$1,234.56');
    expect(formatMinor(-50, 'USD')).toBe('-$0.50');
    expect(formatMinor(12_900, 'KRW')).toBe('₩12,900');
  });

  it('does not put a minus sign on an amount that rounds to zero', () => {
    expect(formatMinor(-0.3, 'CAD')).toBe('$0.00');
  });
});
