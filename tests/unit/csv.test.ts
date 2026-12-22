import { expect, it } from 'vitest';
import { toCsv } from '@/lib/csv';
import { calculate, type Split } from '@/lib/split';

const base: Split = {
  currency: 'CAD',
  people: [
    { id: 'a', name: '지욱' },
    { id: 'b', name: '' },
  ],
  items: [{ id: 'x', name: 'Milk, 2%', price: '6.00', portions: { a: '2', b: '1' } }],
  tax: '0.60',
};
const lines = (split: Split) => toCsv(split, calculate(split)).split('\r\n');

it('lists items, then totals per person', () => {
  expect(lines(base)).toEqual([
    'Item,Price (CAD),지욱,Person 2,Price per portion',
    '"Milk, 2%",6,2,1,2',
    '',
    ',Bill,지욱,Person 2,',
    'Subtotal,6,4,2,',
    'Tax / discount,0.6,0.4,0.2,',
    'Total,6.6,4.4,2.2,',
  ]);
});

it('adds a column for amounts nobody has taken', () => {
  const items = [...base.items, { id: 'y', name: 'Eggs', price: '4.00', portions: {} }];
  const rows = lines({ ...base, items, tax: '' });
  expect(rows).toContain(',Bill,지욱,Person 2,Not split');
  expect(rows).toContain('Total,10,4,2,4');
});

it('quotes special characters and defuses formulas', () => {
  const items = [{ ...base.items[0], name: '=SUM("A1")' }];
  expect(lines({ ...base, items })[1]).toMatch(/^"'=SUM\(""A1""\)",/);
});

it('rounds prices the way the totals do', () => {
  const items = [{ ...base.items[0], name: 'Milk', price: '12.50' }];
  const rows = lines({ ...base, items, currency: 'KRW', tax: '' });
  expect(rows[1]).toBe('Milk,13,2,1,4');
  expect(rows).toContain('Total,13,9,4,');
});
