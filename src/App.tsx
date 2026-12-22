import { useMemo, useReducer } from 'react';
import { Header } from './components/Header';
import { SplitCards } from './components/SplitCards';
import { SplitTable } from './components/SplitTable';
import { downloadCsv, toCsv } from './lib/csv';
import { formatMinor } from './lib/money';
import { calculate, itemName } from './lib/split';
import { initialState, reducer } from './lib/state';
import { useMediaQuery } from './lib/useMediaQuery';

export function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const bill = useMemo(() => calculate(state), [state]);
  const isWide = useMediaQuery('(min-width: 768px)');
  const View = isWide ? SplitTable : SplitCards;

  const { unassigned, unassignedItems } = bill;
  const amount = (minor: number) => formatMinor(minor, state.currency);
  let notice = '';
  if (unassignedItems.length > 0) {
    const names = unassignedItems.map((item) => itemName(state, state.items.indexOf(item)));
    notice = `${amount(unassigned.total)} is not split yet. Enter portions for ${new Intl.ListFormat('en').format(names)}.`;
  } else if (unassigned.tax !== 0) {
    const kind = unassigned.tax < 0 ? 'discount' : 'tax';
    notice = `The ${amount(Math.abs(unassigned.tax))} ${kind} is not split yet, because the items add up to ${amount(0)}.`;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        currency={state.currency}
        onCurrency={(currency) => dispatch({ type: 'setCurrency', currency })}
        onExport={() => downloadCsv(toCsv(state, bill))}
      />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6">
        <p className="mb-5 text-sm text-ink-soft">
          Enter each item’s price and how many portions everyone took. Tax and discounts are shared
          in proportion.
        </p>
        <View state={state} bill={bill} dispatch={dispatch} />
        <p role="status" className="mt-3 min-h-5 text-sm text-warn">
          {notice}
        </p>
      </main>
      <footer className="flex flex-wrap justify-center gap-x-6 gap-y-2 px-4 py-8 text-xs text-ink-soft">
        <p>MIT License &copy; 2024 Edward Jiwook Kim</p>
        <a
          href="https://github.com/kimjiwook0129/grocery-split.github.io"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink"
        >
          GitHub Repository
        </a>
      </footer>
    </div>
  );
}
