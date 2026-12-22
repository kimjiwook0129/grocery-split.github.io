import { expect, it } from 'vitest';
import { type Action, initialState, MAX_ITEMS, MAX_PEOPLE, reducer } from '@/lib/state';

const run = (...actions: Action[]) => actions.reduce(reducer, initialState);
const repeat = (action: Action, times: number) => new Array<Action>(times).fill(action);

it('stops at the limits', () => {
  expect(run(...repeat({ type: 'addPerson' }, 20)).people).toHaveLength(MAX_PEOPLE);
  expect(run(...repeat({ type: 'addItem' }, 200)).items).toHaveLength(MAX_ITEMS);
});

it('keeps at least one person and one item', () => {
  const state = run(
    ...initialState.people.map(({ id }): Action => ({ type: 'removePerson', id })),
    ...initialState.items.map(({ id }): Action => ({ type: 'removeItem', id })),
  );
  expect(state.people).toHaveLength(1);
  expect(state.items).toHaveLength(1);
});

it('never reuses an id, so a new person does not inherit old portions', () => {
  const [first, second] = initialState.people;
  const [item] = initialState.items;
  const state = run(
    { type: 'setPortion', id: item.id, personId: second.id, portion: '3' },
    { type: 'removePerson', id: second.id },
    { type: 'addPerson' },
  );
  const added = state.people[1];
  expect(added.id).not.toBe(first.id);
  expect(added.id).not.toBe(second.id);
  expect(state.items[0].portions[added.id]).toBeUndefined();
});
