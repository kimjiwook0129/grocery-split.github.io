import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { setWide } from './setup';

const field = (name: string) => screen.getByRole('textbox', { name });
const currency = () => screen.getByRole('combobox', { name: 'Currency' });

describe.each([
  ['table', true],
  ['cards', false],
])('App as %s', (_, wide) => {
  it('splits a bill as it is entered', async () => {
    setWide(wide);
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(currency(), 'USD');

    await user.type(field('Name of person 1'), 'Edward');
    await user.type(field('Name of item 1'), 'Banana');
    await user.type(field('Price of Banana'), '10.00');
    expect(screen.getByRole('status')).toHaveTextContent(
      '$10.00 is not split yet. Enter portions for Banana.',
    );

    await user.type(field('Edward: portions of Banana'), '3');
    await user.type(field('Person 2: portions of Banana'), '1');
    await user.type(field('Tax, or a negative discount'), '2');
    expect(screen.getByText('$9.00')).toBeInTheDocument();
    expect(screen.getByText('$3.00')).toBeInTheDocument();
    expect(screen.getByText('$12.00')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('adds and removes people and items', async () => {
    setWide(wide);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^(Add person|Person)$/ }));
    expect(field('Name of person 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Person 3' }));
    await user.click(screen.getByRole('button', { name: 'Remove Person 2' }));
    expect(screen.queryByRole('button', { name: 'Remove Person 1' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Add item' }));
    expect(field('Name of item 4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Item 4' }));
    expect(screen.queryByRole('textbox', { name: 'Name of item 4' })).toBeNull();
  });
});

describe('keyboard', () => {
  it('moves between cells like a spreadsheet', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(field('Name of person 1'));

    await user.keyboard('{Enter}');
    expect(field('Person 1: portions of Item 1')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(field('Price of Item 1')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(field('Price of Item 1')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(field('Tax, or a negative discount')).toHaveFocus();
  });

  it('keeps left and right inside the text until its edge', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(field('Name of item 1'), 'ab');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('textbox', { name: 'Name of item 1' })).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(field('Price of ab')).toHaveFocus();
  });

  it('adds an item when Enter is pressed on the last one', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(field('Price of Item 3'));
    await user.keyboard('{Enter}');
    expect(field('Price of Item 4')).toHaveFocus();
  });

  it('ignores Enter while a Korean syllable is being composed', () => {
    render(<App />);
    const name = field('Name of item 1');
    name.focus();
    fireEvent.keyDown(name, { key: 'Enter', isComposing: true });
    expect(name).toHaveFocus();
    // Safari reports the same key press this way.
    fireEvent.keyDown(name, { key: 'Enter', keyCode: 229 });
    expect(name).toHaveFocus();
  });
});

it('starts in won, without decimals, and also offers US dollars', async () => {
  const user = userEvent.setup();
  render(<App />);
  expect(currency()).toHaveValue('KRW');
  expect(within(currency()).getAllByRole('option')).toHaveLength(2);
  await user.type(field('Price of Item 1'), '12,900');
  expect(field('Price of Item 1')).toHaveValue('12900');
  const totals = screen.getByRole('row', { name: /^Total/ });
  expect(within(totals).getByText('₩12,900')).toBeInTheDocument();
});

it('keeps cents when the currency is switched and back', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.selectOptions(currency(), 'USD');
  await user.type(field('Price of Item 1'), '12.50');
  await user.selectOptions(currency(), 'KRW');
  await user.selectOptions(currency(), 'USD');
  expect(field('Price of Item 1')).toHaveValue('12.50');
});

it('says so when tax has no subtotal to follow', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(field('Price of Item 1'), '10');
  await user.type(field('Person 1: portions of Item 1'), '1');
  await user.type(field('Price of Item 2'), '-10');
  await user.type(field('Person 1: portions of Item 2'), '1');
  await user.type(field('Tax, or a negative discount'), '5');
  expect(screen.getByRole('status')).toHaveTextContent(
    'The ₩5 tax is not split yet, because the items add up to ₩0.',
  );
});

it('flips tax into a discount on phones, whose keypads have no minus key', async () => {
  setWide(false);
  const user = userEvent.setup();
  render(<App />);
  await user.type(field('Tax, or a negative discount'), '5');
  await user.click(screen.getByRole('button', { name: 'Switch between tax and discount' }));
  expect(field('Tax, or a negative discount')).toHaveValue('-5');
});
