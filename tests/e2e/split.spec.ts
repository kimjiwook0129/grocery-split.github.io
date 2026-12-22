import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const PEOPLE = ['Edward', 'David', 'Jiwook'];
const ITEMS = [
  ['Apple', '12.99', '1', '1', '1'],
  ['Banana', '2.59', '4', '3', '3'],
  ['Orange', '9.99', '1', '1', '1'],
  ['Pasta', '11.49', '4', '2', '2'],
];

const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });

const selectDollars = (page: Page) =>
  page.getByRole('combobox', { name: 'Currency' }).selectOption('USD');

async function enterBill(page: Page) {
  await selectDollars(page);
  await page.getByRole('button', { name: /^(Add person|Person)$/ }).click();
  await page.getByRole('button', { name: 'Add item' }).click();
  for (const [idx, name] of PEOPLE.entries())
    await field(page, `Name of person ${idx + 1}`).fill(name);
  for (const [idx, [name, price, ...portions]] of ITEMS.entries()) {
    await field(page, `Name of item ${idx + 1}`).fill(name);
    await field(page, `Price of ${name}`).fill(price);
    for (const [person, portion] of portions.entries()) {
      await field(page, `${PEOPLE[person]}: portions of ${name}`).fill(portion);
    }
  }
  await field(page, 'Tax, or a negative discount').fill('4.82');
}

let problems: string[];

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto('./');
});

test.afterEach(() => {
  expect(problems).toEqual([]);
});

test('splits a real bill to the cent', async ({ page }) => {
  await enterBill(page);
  await expect(page.getByText('$41.88')).toBeVisible();
  await expect(page.getByText('$16.32')).toBeVisible();
  await expect(page.getByText('$12.78')).toHaveCount(2);
  await expect(page.getByRole('status')).toBeEmpty();
});

test('exports a CSV that opens with names intact', async ({ page }) => {
  await enterBill(page);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^grocery-split-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = await readFile(await download.path(), 'utf8');
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain('Item,Price (USD),Edward,David,Jiwook,Price per portion');
  expect(csv).toContain('Total,41.88,16.32,12.78,12.78,');
});

test('keeps entries when the layout changes', async ({ page }) => {
  await enterBill(page);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('table')).toHaveCount(width < 768 ? 0 : 1);
    await expect(field(page, 'Price of Pasta')).toHaveValue('11.49');
    await expect(page.getByText('$16.32')).toBeVisible();
  }
});

test('keeps the caret in place while correcting a number', async ({ page }) => {
  await selectDollars(page);
  const price = field(page, 'Price of Item 1');
  await price.fill('1250');
  await price.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 2));
  await page.keyboard.type('x.');
  await expect(price).toHaveValue('12.50');
  await page.keyboard.type('9');
  await expect(price).toHaveValue('12.95');
});

test('keeps keyboard focus after removing a person or item', async ({ page }) => {
  const remove = (name: string) => page.getByRole('button', { name: `Remove ${name}` });
  await remove('Item 3').press('Enter');
  await expect(remove('Item 2')).toBeFocused();
  await remove('Item 1').press('Enter');
  await expect(page.getByRole('button', { name: 'Add item' })).toBeFocused();
  await remove('Person 1').press('Enter');
  await expect(page.getByRole('button', { name: /^(Add person|Person)$/ })).toBeFocused();
});

test('never scrolls the page sideways, even with ten people', async ({ page }) => {
  const addPerson = page.getByRole('button', { name: /^(Add person|Person)$/ });
  for (let count = 2; count < 10; count++) await addPerson.click();
  await expect(addPerson).toBeDisabled();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        { message: `sideways overflow at ${width}px` },
      )
      .toBe(0);
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await enterBill(page);
    await field(page, 'Edward: portions of Apple').fill('');
    await field(page, 'David: portions of Apple').fill('');
    await field(page, 'Jiwook: portions of Apple').fill('');
    await expect(page.getByRole('status')).toContainText('is not split yet');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
