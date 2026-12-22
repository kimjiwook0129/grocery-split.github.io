import { CURRENCIES, toMinor, toNumber } from './money';
import { type Bill, itemName, personName, type Shares, type Split } from './split';

function cell(value: string | number): string {
  let text = String(value);
  // Spreadsheets run text that starts like a formula; a leading apostrophe keeps it as text.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(split: Split, bill: Bill): string {
  const { decimals } = CURRENCIES[split.currency];
  const amount = (minor: number) => Number((minor / 10 ** decimals).toFixed(decimals));
  const hasUnassigned = bill.unassigned.total !== 0 || bill.unassignedItems.length > 0;

  const totalRow = (label: string, key: keyof Shares) => [
    label,
    amount(bill.overall[key]),
    ...split.people.map(({ id }) => amount(bill.byPerson[id][key])),
    hasUnassigned ? amount(bill.unassigned[key]) : '',
  ];

  const rows: (string | number)[][] = [
    [
      'Item',
      `Price (${split.currency})`,
      ...split.people.map((_, idx) => personName(split, idx)),
      'Price per portion',
    ],
    ...split.items.map((item, idx) => {
      const each = bill.perPortion[item.id];
      return [
        itemName(split, idx),
        amount(toMinor(item.price, split.currency)),
        ...split.people.map(({ id }) => toNumber(item.portions[id] ?? '')),
        each === null ? '' : amount(each),
      ];
    }),
    [],
    [
      '',
      'Bill',
      ...split.people.map((_, idx) => personName(split, idx)),
      hasUnassigned ? 'Not split' : '',
    ],
    totalRow('Subtotal', 'subtotal'),
    totalRow('Tax / discount', 'tax'),
    totalRow('Total', 'total'),
  ];
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

export function downloadCsv(csv: string, date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  // The byte order mark makes Excel read names in Korean and other scripts correctly.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `grocery-split-${day}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
