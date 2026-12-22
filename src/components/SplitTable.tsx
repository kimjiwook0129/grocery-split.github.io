import { keepFocus } from '@/lib/keepFocus';
import { CURRENCIES, formatMinor } from '@/lib/money';
import { itemName, personName, type Shares } from '@/lib/split';
import { MAX_ITEMS, MAX_PEOPLE } from '@/lib/state';
import { cellProps, useCellNavigation } from '@/lib/useCellNavigation';
import { CloseIcon, PlusIcon } from './Icons';
import { NumberField } from './NumberField';
import type { SplitViewProps } from './types';

// Names and row actions stay in view while the people columns scroll between them.
const STICKY = 'sticky left-0 z-1 bg-surface';
const STICKY_END = 'sticky right-0 z-1 bg-surface';

/** Wide layout: one grid for items and totals, so every person reads as a column. */
export function SplitTable({ state, bill, dispatch }: SplitViewProps) {
  const { currency, people, items, tax } = state;
  const { decimals } = CURRENCIES[currency];
  const taxRow = items.length + 1;
  const { container, onKeyDown, addItemAndFocus } = useCellNavigation(items.length, () =>
    dispatch({ type: 'addItem' }),
  );

  const totalCells = (key: keyof Shares, className = '') =>
    people.map(({ id }) => (
      <td key={id} className={`px-1.5 text-right tabular-nums ${className}`}>
        <span className="pr-2.5">{formatMinor(bill.byPerson[id][key], currency)}</span>
      </td>
    ));

  return (
    <div className="card overflow-hidden" ref={container}>
      <div className="scroll-pr-32 scroll-pl-52 overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-sm" onKeyDown={onKeyDown}>
          <thead>
            <tr className="[&>*]:border-b [&>*]:border-line [&>*]:py-3">
              <th scope="col" className={`${STICKY} min-w-48 px-5 text-left font-medium`}>
                Item
              </th>
              <th scope="col" className="w-32 min-w-28 px-4 text-right font-medium">
                Price
              </th>
              {people.map((person, idx) => (
                <th key={person.id} scope="col" className="w-32 min-w-28 px-1.5 font-medium">
                  <div className="group relative">
                    <input
                      {...cellProps(0, idx + 2)}
                      aria-label={`Name of person ${idx + 1}`}
                      placeholder={`Person ${idx + 1}`}
                      value={person.name}
                      maxLength={40}
                      autoComplete="off"
                      className="field text-right font-medium"
                      onChange={(event) =>
                        dispatch({ type: 'renamePerson', id: person.id, name: event.target.value })
                      }
                    />
                    {people.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${personName(state, idx)}`}
                        className="absolute -top-2 -left-1 grid size-5 place-items-center rounded-full border border-line-strong bg-surface text-ink-soft opacity-0 transition-opacity pointer-coarse:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-ink [&_svg]:size-3"
                        data-remove="person"
                        onClick={(event) => {
                          keepFocus(event.currentTarget);
                          dispatch({ type: 'removePerson', id: person.id });
                        }}
                      >
                        <CloseIcon />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th
                scope="col"
                className="w-28 min-w-24 px-4 text-right font-medium whitespace-nowrap"
              >
                Per portion
              </th>
              <td className={`${STICKY_END} w-px pr-5 pl-2 text-right`}>
                <button
                  type="button"
                  className="button"
                  data-add="person"
                  disabled={people.length >= MAX_PEOPLE}
                  onClick={() => dispatch({ type: 'addPerson' })}
                >
                  <PlusIcon />
                  Person
                </button>
              </td>
            </tr>
          </thead>

          <tbody>
            {items.map((item, idx) => {
              const row = idx + 1;
              const each = bill.perPortion[item.id];
              return (
                <tr key={item.id} className="group [&>*]:py-1 first:[&>*]:pt-3">
                  <th scope="row" className={`${STICKY} pr-1.5 pl-2.5 font-normal`}>
                    <input
                      {...cellProps(row, 0)}
                      aria-label={`Name of item ${row}`}
                      placeholder={`Item ${row}`}
                      value={item.name}
                      maxLength={80}
                      autoComplete="off"
                      className="field"
                      onChange={(event) =>
                        dispatch({
                          type: 'editItem',
                          id: item.id,
                          change: { name: event.target.value },
                        })
                      }
                    />
                  </th>
                  <td className="px-1.5">
                    <NumberField
                      {...cellProps(row, 1)}
                      aria-label={`Price of ${itemName(state, idx)}`}
                      placeholder={decimals > 0 ? '0.00' : '0'}
                      value={item.price}
                      decimals={decimals}
                      negative
                      onValue={(price) =>
                        dispatch({ type: 'editItem', id: item.id, change: { price } })
                      }
                    />
                  </td>
                  {people.map((person, personIdx) => (
                    <td key={person.id} className="px-1.5">
                      <NumberField
                        {...cellProps(row, personIdx + 2)}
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
                    </td>
                  ))}
                  <td className="px-4 text-right text-ink-soft tabular-nums">
                    {each === null ? '–' : formatMinor(each, currency)}
                  </td>
                  <td className={`${STICKY_END} pr-5`}>
                    {items.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${itemName(state, idx)}`}
                        className="icon-button ml-auto"
                        data-remove="item"
                        onClick={(event) => {
                          keepFocus(event.currentTarget);
                          dispatch({ type: 'removeItem', id: item.id });
                        }}
                      >
                        <CloseIcon />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className={`${STICKY} px-2.5 pt-1 pb-4`} colSpan={2}>
                <button
                  type="button"
                  className="button"
                  data-add="item"
                  disabled={items.length >= MAX_ITEMS}
                  onClick={() => addItemAndFocus()}
                >
                  <PlusIcon />
                  Add item
                </button>
              </td>
              <td colSpan={people.length + 2} />
            </tr>
          </tbody>

          <tfoot>
            <tr className="[&>*]:border-t [&>*]:border-line [&>*]:pt-4 [&>*]:pb-1.5">
              <th scope="row" className={`${STICKY} px-5 text-left font-normal text-ink-soft`}>
                Subtotal
              </th>
              <td className="px-4 text-right tabular-nums">
                {formatMinor(bill.overall.subtotal, currency)}
              </td>
              {totalCells('subtotal')}
              <td colSpan={2} />
            </tr>
            <tr className="[&>*]:py-1.5">
              <th scope="row" className={`${STICKY} px-5 text-left font-normal text-ink-soft`}>
                Tax or discount (−)
              </th>
              <td className="px-1.5">
                <NumberField
                  {...cellProps(taxRow, 1)}
                  aria-label="Tax, or a negative discount"
                  placeholder={decimals > 0 ? '0.00' : '0'}
                  value={tax}
                  decimals={decimals}
                  negative
                  onValue={(value) => dispatch({ type: 'setTax', tax: value })}
                />
              </td>
              {totalCells('tax')}
              <td colSpan={2} />
            </tr>
            <tr className="[&>*]:pt-2 [&>*]:pb-5 [&>*]:text-lg [&>*]:font-semibold">
              <th scope="row" className={`${STICKY} px-5 text-left`}>
                Total
              </th>
              <td className="px-4 text-right tabular-nums">
                {formatMinor(bill.overall.total, currency)}
              </td>
              {totalCells('total', 'text-accent')}
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
