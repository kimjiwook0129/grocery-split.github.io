import { CURRENCIES, type Currency } from '@/lib/money';
import { DownloadIcon } from './Icons';

interface Props {
  currency: Currency;
  onCurrency: (currency: Currency) => void;
  onExport: () => void;
}

export function Header({ currency, onCurrency, onExport }: Props) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
        <h1 className="text-[15px] font-semibold tracking-tight whitespace-nowrap">
          Grocery Split
        </h1>
        <div className="flex items-center gap-2">
          <select
            aria-label="Currency"
            value={currency}
            onChange={(event) => onCurrency(event.target.value as Currency)}
            className="button pr-2"
          >
            {Object.entries(CURRENCIES).map(([code, { symbol }]) => (
              <option key={code} value={code}>
                {symbol} {code}
              </option>
            ))}
          </select>
          <button type="button" className="button" onClick={onExport}>
            <DownloadIcon />
            <span>
              Export<span className="max-sm:sr-only"> CSV</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
