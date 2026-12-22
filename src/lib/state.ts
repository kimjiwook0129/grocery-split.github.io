import type { Currency } from './money';
import type { Item, Person, Split } from './split';

export const MAX_PEOPLE = 10;
export const MAX_ITEMS = 100;

export interface State extends Split {
  /** Source of ids for new people and items. */
  nextId: number;
}

export type Action =
  | { type: 'setCurrency'; currency: Currency }
  | { type: 'addPerson' }
  | { type: 'removePerson'; id: string }
  | { type: 'renamePerson'; id: string; name: string }
  | { type: 'addItem' }
  | { type: 'removeItem'; id: string }
  | { type: 'editItem'; id: string; change: Partial<Pick<Item, 'name' | 'price'>> }
  | { type: 'setPortion'; id: string; personId: string; portion: string }
  | { type: 'setTax'; tax: string };

const newPerson = (id: number): Person => ({ id: `p${id}`, name: '' });
const newItem = (id: number): Item => ({ id: `i${id}`, name: '', price: '', portions: {} });

export const initialState: State = {
  currency: 'KRW',
  people: [newPerson(1), newPerson(2)],
  items: [newItem(3), newItem(4), newItem(5)],
  tax: '',
  nextId: 6,
};

const updateById = <T extends { id: string }>(list: T[], id: string, update: (entry: T) => T) =>
  list.map((entry) => (entry.id === id ? update(entry) : entry));

export function reducer(state: State, action: Action): State {
  const { people, items, nextId } = state;
  switch (action.type) {
    case 'setCurrency':
      return { ...state, currency: action.currency };
    case 'addPerson':
      if (people.length >= MAX_PEOPLE) return state;
      return { ...state, people: [...people, newPerson(nextId)], nextId: nextId + 1 };
    case 'removePerson':
      if (people.length === 1) return state;
      return { ...state, people: people.filter(({ id }) => id !== action.id) };
    case 'renamePerson':
      return {
        ...state,
        people: updateById(people, action.id, (person) => ({ ...person, name: action.name })),
      };
    case 'addItem':
      if (items.length >= MAX_ITEMS) return state;
      return { ...state, items: [...items, newItem(nextId)], nextId: nextId + 1 };
    case 'removeItem':
      if (items.length === 1) return state;
      return { ...state, items: items.filter(({ id }) => id !== action.id) };
    case 'editItem':
      return {
        ...state,
        items: updateById(items, action.id, (item) => ({ ...item, ...action.change })),
      };
    case 'setPortion':
      return {
        ...state,
        items: updateById(items, action.id, (item) => ({
          ...item,
          portions: { ...item.portions, [action.personId]: action.portion },
        })),
      };
    case 'setTax':
      return { ...state, tax: action.tax };
  }
}
