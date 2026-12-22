import { keepFocus } from '@/lib/keepFocus';
import { CURRENCIES, formatMinor } from '@/lib/money';
import { itemName, personName } from '@/lib/split';
import { MAX_ITEMS, MAX_PEOPLE } from '@/lib/state';
import { CloseIcon, PlusIcon } from './Icons';
import { NumberField } from './NumberField';
import type { SplitViewProps } from './types';

const flipSign = (text: string) => (text.startsWith('-') ? text.slice(1) : `-${text}`);

/** Narrow layout: people, then a card per item, then what each person owes. */
export function SplitCards({ state, bill, dispatch }: SplitViewProps) {
  const { currency, people, items, tax } = state;
  const { decimals } = CURRENCIES[currency];
  const pricePlaceholder = decimals > 0 ? '0.00' : '0';

  return (
    <div className="space-y-6">
      <section aria-labelledby="people-heading">
        <h2 id="people-heading" className="mb-2 text-sm font-medium">
          People
        </h2>
        <ul className="card divide-y divide-line">
          {people.map((person, idx) => (
            <li key={person.id} className="flex items-center gap-1 p-2">
              <input
                aria-label={`Name of person ${idx + 1}`}
                placeholder={`Person ${idx + 1}`}
                value={person.name}
                maxLength={40}
                autoComplete="off"
                className="field"
                onChange={(event) =>
                  dispatch({ type: 'renamePerson', id: person.id, name: event.target.value })
                }
              />
              {people.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove ${personName(state, idx)}`}
                  className="icon-button"
                  data-remove="person"
                  onClick={(event) => {
                    keepFocus(event.currentTarget);
                    dispatch({ type: 'removePerson', id: person.id });
                  }}
                >
                  <CloseIcon />
                </button>
              )}
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="button mt-2 w-full"
          data-add="person"
          disabled={people.length >= MAX_PEOPLE}
          onClick={() => dispatch({ type: 'addPerson' })}
        >
          <PlusIcon />
          Add person
        </button>
      </section>

      <section aria-labelledby="items-heading">
        <h2 id="items-heading" className="mb-2 text-sm font-medium">
          Items
        </h2>
        <ul className="space-y-2">
          {items.map((item, idx) => {
            const each = bill.perPortion[item.id];
            return (
              <li key={item.id} className="card p-2">
                <div className="flex items-center gap-1.5">
                  <input
                    aria-label={`Name of item ${idx + 1}`}
                    placeholder={`Item ${idx + 1}`}
                    value={item.name}
                    maxLength={80}
                    autoComplete="off"
                    className="field min-w-0 flex-1 font-medium"
                    onChange={(event) =>
                      dispatch({
                        type: 'editItem',
                        id: item.id,
                        change: { name: event.target.value },
                      })
                    }
                  />
                  <div className="w-28 shrink-0">
                    <NumberField
                      aria-label={`Price of ${itemName(state, idx)}`}
                      placeholder={pricePlaceholder}
                      value={item.price}
                      decimals={decimals}
                      negative
                      onValue={(price) =>
                        dispatch({ type: 'editItem', id: item.id, change: { price } })
                      }
                    />
                  </div>
                  {items.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove ${itemName(state, idx)}`}
                      className="icon-button"
                      data-remove="item"
                      onClick={(event) => {
                        keepFocus(event.currentTarget);
                        dispatch({ type: 'removeItem', id: item.id });
                      }}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 px-1">
                  {people.map((person, personIdx) => (
                    <label
                      key={person.id}
                      htmlFor={`${item.id}-${person.id}`}
                      className="flex items-center gap-2"
                    >
                      <span className="min-w-0 flex-1 truncate pl-1.5 text-sm text-ink-soft">
                        {personName(state, personIdx)}
                      </span>
                      <span className="w-16 shrink-0">
                        <NumberField
                          id={`${item.id}-${person.id}`}
                          aria-label={`${personName(state, personIdx)}: portions of ${itemName(state, idx)}`}
                          placeholder="0"
                          value={item.portions[person.id] ?? ''}
                          decimals={3}
                          onValue={(portion) =>
                            dispatch({
                              type: 'setPortion',
                              id: item.id,
                              personId: person.id,
                              portion,
                            })
                          }
                        />
                      </span>
                    </label>
                  ))}
                </div>
                {each !== null && (
                  <p className="mt-2 px-2.5 pb-1 text-right text-xs text-ink-soft tabular-nums">
                    {formatMinor(each, currency)} per portion
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="button mt-2 w-full"
          data-add="item"
          disabled={items.length >= MAX_ITEMS}
          onClick={() => dispatch({ type: 'addItem' })}
        >
          <PlusIcon />
          Add item
        </button>
      </section>

      <section aria-labelledby="total-heading">
        <h2 id="total-heading" className="mb-2 text-sm font-medium">
          Total
        </h2>
        <div className="card">
          <dl className="space-y-1 p-4 text-sm">
            <div className="flex h-10 items-center justify-between">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd className="pr-2.5 tabular-nums">
                {formatMinor(bill.overall.subtotal, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex-1 text-ink-soft">Tax or discount (−)</dt>
              <dd className="flex items-center gap-1.5">
                {/* Phone number pads have no minus key. */}
                <button
                  type="button"
                  className="icon-button text-base"
                  aria-label="Switch between tax and discount"
                  onClick={() => dispatch({ type: 'setTax', tax: flipSign(tax) })}
                >
                  ±
                </button>
                <span className="w-28">
                  <NumberField
                    aria-label="Tax, or a negative discount"
                    placeholder={pricePlaceholder}
                    value={tax}
                    decimals={decimals}
                    negative
                    onValue={(value) => dispatch({ type: 'setTax', tax: value })}
                  />
                </span>
              </dd>
            </div>
            <div className="flex h-10 items-center justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd className="pr-2.5 tabular-nums">{formatMinor(bill.overall.total, currency)}</dd>
            </div>
          </dl>
          <ul className="divide-y divide-line border-t border-line px-4">
            {people.map((person, idx) => {
              const share = bill.byPerson[person.id];
              return (
                <li key={person.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{personName(state, idx)}</p>
                    <p className="text-xs text-ink-soft tabular-nums">
                      {formatMinor(share.subtotal, currency)}
                      {share.tax < 0 ? ' − ' : ' + '}
                      {formatMinor(Math.abs(share.tax), currency)}
                      {share.tax < 0 ? ' discount' : ' tax'}
                    </p>
                  </div>
                  <p className="pr-2.5 text-lg font-semibold text-accent tabular-nums">
                    {formatMinor(share.total, currency)}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
