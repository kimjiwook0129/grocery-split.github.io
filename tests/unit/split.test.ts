import { describe, expect, it } from 'vitest';
import { allocate, calculate, type Split } from '@/lib/split';

/** Rows are [name, price, ...portions]. */
function split(
  rows: [string, string, ...string[]][],
  tax = '',
  currency: Split['currency'] = 'USD',
) {
  const people = rows[0].slice(2).map((_, idx) => ({ id: `p${idx}`, name: '' }));
  const items = rows.map(([name, price, ...portions], idx) => ({
    id: `i${idx}`,
    name,
    price,
    portions: Object.fromEntries(portions.map((portion, person) => [`p${person}`, portion])),
  }));
  return { currency, people, items, tax };
}
const totals = (input: Split) => {
  const { byPerson } = calculate(input);
  return input.people.map(({ id }) => byPerson[id].total);
};
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

describe('allocate', () => {
  it('hands leftover units to the shares that lost the most', () => {
    expect(allocate(10, [3.2, 3.5, 3.3])).toEqual([3, 4, 3]);
    expect(allocate(100, [100 / 3, 100 / 3, 100 / 3])).toEqual([34, 33, 33]);
  });

  it('works for negative totals', () => {
    expect(sum(allocate(-100, [-100 / 3, -100 / 3, -100 / 3]))).toBe(-100);
  });
});

describe('calculate', () => {
  it('matches the bill from the original README', () => {
    const input = split(
      [
        ['Apple', '12.99', '1', '1', '1'],
        ['Banana', '2.59', '4', '3', '3'],
        ['Orange', '9.99', '1', '1', '1'],
        ['Pasta', '11.49', '4', '2', '2'],
      ],
      '4.82',
    );
    const bill = calculate(input);
    expect(bill.overall).toEqual({ subtotal: 3706, tax: 482, total: 4188 });
    expect(totals(input)).toEqual([1632, 1278, 1278]);
    expect(bill.perPortion.i0).toBeCloseTo(433);
    expect(bill.unassigned.total).toBe(0);
  });

  it('adds up to the bill even when it does not divide evenly', () => {
    expect(totals(split([['Cake', '10.00', '1', '1', '1']]))).toEqual([334, 333, 333]);
    expect(totals(split([['Cake', '10000', '1', '1', '1']], '', 'KRW'))).toEqual([
      3334, 3333, 3333,
    ]);
  });

  it('accepts fractional portions', () => {
    expect(totals(split([['Cheese', '9.00', '0.5', '1']]))).toEqual([300, 600]);
  });

  it('shares a discount in proportion', () => {
    expect(totals(split([['Tea', '10.00', '3', '1']], '-2.00'))).toEqual([600, 200]);
  });

  it('sets aside items nobody has taken, with their share of the tax', () => {
    const bill = calculate(
      split(
        [
          ['Milk', '6.00', '1', '1'],
          ['Eggs', '4.00', '', '0'],
          ['', '', '', ''],
        ],
        '1.00',
      ),
    );
    expect(bill.unassigned).toEqual({ subtotal: 400, tax: 40, total: 440 });
    expect(bill.unassignedItems.map(({ name }) => name)).toEqual(['Eggs']);
    expect(bill.perPortion.i1).toBeNull();
    expect(bill.byPerson.p0.total).toBe(330);
  });

  it('leaves tax unassigned while there is no subtotal to follow', () => {
    const bill = calculate(split([['', '', '1', '1']], '5.00'));
    expect(bill.byPerson.p0.total).toBe(0);
    expect(bill.unassigned.total).toBe(500);
  });

  it('always adds up, and never moves anyone by more than a cent per rounding', () => {
    let seed = 7;
    const random = (max: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return Math.floor((seed / 2_147_483_648) * max);
    };
    for (let run = 0; run < 2000; run++) {
      const peopleCount = 1 + random(10);
      const rows = Array.from({ length: 1 + random(20) }, () => {
        const portions = Array.from({ length: peopleCount }, () => String(random(5)));
        return ['', (random(5000) / 100).toFixed(2), ...portions] as [string, string, ...string[]];
      });
      const input = split(rows, ((random(3000) - 500) / 100).toFixed(2));
      const bill = calculate(input);

      const shares = [...Object.values(bill.byPerson), bill.unassigned];
      for (const key of ['subtotal', 'tax', 'total'] as const) {
        expect(sum(shares.map((share) => share[key]))).toBe(bill.overall[key]);
      }

      // The original app's formula, before it rounded for display.
      const { subtotal, tax } = bill.overall;
      input.people.forEach(({ id }, person) => {
        const exact = sum(
          rows.map(([, price, ...portions]) => {
            const count = sum(portions.map(Number));
            return count ? (Number(price) * 100 * Number(portions[person])) / count : 0;
          }),
        );
        const expected = exact + (subtotal ? (tax * exact) / subtotal : 0);
        expect(Math.abs(bill.byPerson[id].total - expected)).toBeLessThan(2);
      });
    }
  });
});
