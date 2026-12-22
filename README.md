# Grocery Split

[![CI](https://github.com/kimjiwook0129/grocery-split.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/kimjiwook0129/grocery-split.github.io/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Splits a grocery bill by how much of each item everyone took.

**[Open Grocery Split →](https://kimjiwook0129.github.io/grocery-split.github.io/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/split-dark.png">
  <img src="docs/images/split-light.png" alt="A table of four items split between three people, with each person's subtotal, tax and total below">
</picture>

## Why

Buying in bulk with friends is cheaper, but nobody takes the same amount. If three of us buy a box of 50 apples and take 30, 15 and 5, an even split is unfair. Grocery Split divides every item by the portions each person took.

## How to use it

1. **Name the people** sharing the bill, up to 10.
2. **Enter each item** with its price and the portions each person took, up to 100 items. For 10 bananas shared 4, 3 and 3, enter exactly that. Fractions such as `0.5` work too.
3. **Enter the tax** from the receipt. For a discount, enter a negative number, or tap **±** on a phone.
4. **Read the Total row.** That is what each person owes.

Amounts are in Korean won. Switch to US dollars at the top of the page.

**Export CSV** saves the split for a spreadsheet. Entries live only in the open page, so export before closing it.

On a computer, <kbd>Enter</kbd> and the arrow keys move between cells. <kbd>Enter</kbd> on the last item adds another.

## How the bill is divided

- **Items:** each person pays `price × their portions ÷ all portions`.
- **Tax and discounts:** shared in proportion to each person's subtotal.
- **Rounding:** leftover won or cents go to whoever lost the most to rounding, so the shares always add up to the receipt.
- **Unclaimed amounts:** an item without portions is called out below the table instead of quietly going missing. So is tax while the items add up to zero.

## Development

Requires Node.js 22.23.4 or later.

```bash
npm install
npm run dev        # http://localhost:5173/grocery-split.github.io/
npm run format     # format and lint
npm test           # unit tests

npx playwright install chromium    # once
npm run build && npm run test:e2e  # browser tests against the production build
```

| Path | Contents |
|---|---|
| `src/lib/` | Bill calculation, money handling, state and CSV export, all without UI code |
| `src/components/` | `SplitTable` for wide screens, `SplitCards` for phones |
| `tests/` | Unit tests (Vitest) and browser and accessibility tests (Playwright, axe) |

GitHub Actions runs every check on pull requests, and deploys `main` to GitHub Pages once they pass.

Built with [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/) and [Tailwind CSS](https://tailwindcss.com/).

## License

[MIT](LICENSE) © 2024 Edward Jiwook Kim
