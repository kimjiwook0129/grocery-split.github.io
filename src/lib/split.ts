import { type Currency, toMinor, toNumber } from './money';

export interface Person {
  id: string;
  name: string;
}

/** Amounts stay as typed text; see cleanNumber. */
export interface Item {
  id: string;
  name: string;
  price: string;
  /** Portion taken, by person id. */
  portions: Record<string, string>;
}

export interface Split {
  currency: Currency;
  people: Person[];
  items: Item[];
  /** Tax, or a discount when negative. */
  tax: string;
}

export interface Shares {
  subtotal: number;
  tax: number;
  total: number;
}

/** All amounts are in minor units (cents or won). */
export interface Bill {
  overall: Shares;
  byPerson: Record<string, Shares>;
  /** Price of one portion by item id, or null when nobody has a portion. */
  perPortion: Record<string, number | null>;
  /** What no one is paying for yet, including its share of the tax. */
  unassigned: Shares;
  unassignedItems: Item[];
}

/**
 * Rounds shares to whole units that add up to exactly `total`.
 * Leftover units go to the shares that lost the most to rounding down.
 */
export function allocate(total: number, shares: number[]): number[] {
  const rounded = shares.map(Math.floor);
  const leftover = total - rounded.reduce((sum, share) => sum + share, 0);
  const byLoss = shares
    .map((share, idx) => ({ idx, loss: share - rounded[idx] }))
    .sort((a, b) => b.loss - a.loss);
  for (const { idx } of byLoss.slice(0, leftover)) rounded[idx] += 1;
  return rounded.map((share) => share + 0);
}

export const personName = ({ people }: Split, idx: number) =>
  people[idx].name.trim() || `Person ${idx + 1}`;

export const itemName = ({ items }: Split, idx: number) =>
  items[idx].name.trim() || `Item ${idx + 1}`;

export function calculate({ currency, people, items, tax: taxText }: Split): Bill {
  const perPortion: Bill['perPortion'] = {};
  const unassignedItems: Item[] = [];
  // One share per person, plus a last one for whatever is not assigned to anyone.
  const exact = new Array<number>(people.length + 1).fill(0);
  let subtotal = 0;

  for (const item of items) {
    const price = toMinor(item.price, currency);
    const portions = people.map(({ id }) => toNumber(item.portions[id] ?? ''));
    const portionCount = portions.reduce((sum, portion) => sum + portion, 0);

    subtotal += price;
    perPortion[item.id] = portionCount > 0 ? price / portionCount : null;
    if (portionCount > 0) {
      for (const [idx, portion] of portions.entries()) {
        exact[idx] += (price * portion) / portionCount;
      }
    } else if (price !== 0) {
      exact[people.length] += price;
      unassignedItems.push(item);
    }
  }

  const tax = toMinor(taxText, currency);
  const subtotals = allocate(subtotal, exact);
  // Tax follows each share of the subtotal. With no subtotal there is nothing to follow.
  const taxes = allocate(
    tax,
    exact.map((share, idx) => {
      if (subtotal !== 0) return (tax * share) / subtotal;
      return idx === people.length ? tax : 0;
    }),
  );

  const shares = subtotals.map((share, idx) => ({
    subtotal: share,
    tax: taxes[idx],
    total: share + taxes[idx],
  }));
  return {
    overall: { subtotal, tax, total: subtotal + tax },
    byPerson: Object.fromEntries(people.map(({ id }, idx) => [id, shares[idx]])),
    perPortion,
    unassigned: shares[people.length],
    unassignedItems,
  };
}
