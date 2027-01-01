# Playwright + TypeScript test framework

[![Tests](https://github.com/hmik2003/playwright-typescript-framework/actions/workflows/tests.yml/badge.svg)](https://github.com/hmik2003/playwright-typescript-framework/actions/workflows/tests.yml)
[![Number of tests](https://img.shields.io/endpoint?url=https://hmik2003.github.io/playwright-typescript-framework/badge.json)](https://hmik2003.github.io/playwright-typescript-framework/)
![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

UI, API, database and accessibility tests for Chai Stop, a small online tea shop. The shop is part of this repository, so the tests never depend on somebody else's website being up.

**[Open the latest test report](https://hmik2003.github.io/playwright-typescript-framework/)** · [See the runs](https://github.com/hmik2003/playwright-typescript-framework/actions/workflows/tests.yml)

![The shop under test](docs/shop.png)

## What is tested

| Area | Examples | File |
| --- | --- | --- |
| Accounts | Sign up, sign in, sign out, pages that need an account | [accounts](tests/api/accounts.spec.ts), [account](tests/ui/account.spec.ts) |
| Products | Search, sorting, sold out and low stock | [products](tests/api/products.spec.ts), [shop](tests/ui/shop.spec.ts) |
| Cart | Quantity limits, coupons, free delivery from exactly Rs 3,000 | [cart API](tests/api/cart.spec.ts), [cart UI](tests/ui/cart.spec.ts) |
| Orders | Checkout, required fields, privacy between customers, double clicks | [orders](tests/api/orders.spec.ts), [checkout](tests/ui/checkout.spec.ts) |
| Database | Saved amounts add up, stock goes down, two customers racing for the last item | [database](tests/api/database.spec.ts) |
| Network problems | Server errors, lost connection, ended session | [network problems](tests/ui/network-problems.spec.ts) |
| Accessibility | WCAG 2.2 A and AA with axe on six pages, keyboard sign-in | [accessibility](tests/ui/accessibility.spec.ts) |

The browser tests run on Chromium, Firefox, WebKit and a phone-sized screen.

## Do the tests really find bugs?

A green run only means something if the tests can also turn red. The shop therefore has ten bugs that can be switched on, one at a time. For each bug, CI starts the shop with it and checks that at least one test fails.

| Planted bug | Found by |
| --- | --- |
| Free delivery starts one rupee too late | `a cart of Rs 3000 pays Rs 0` |
| The subtotal ignores the quantity | `the subtotal is price times quantity, added up` |
| Expired coupons still work | `an expired coupon is refused` |
| The last item can be sold twice | `two customers cannot buy the same last item` |
| A customer can read someone else's order | `a customer cannot open someone else's order` |
| Signing out does not end the session | `a token stops working after signing out` |
| Search depends on capital letters | `"KAHWA" finds 2 products` |
| A double click sends the order twice | `a double click sends one order` |
| HTML in a product name runs on the page | `a product name with HTML in it is shown as plain text` |
| The email field has no label | `a customer can sign in with only the keyboard` |

## Run it

You need Node 24 or newer.

```bash
npm ci
npx playwright install

npm test                      # everything
npm run test:api              # API and database only, about 5 seconds
npm run test:ui               # Chromium only
npm run test:bugs             # plant all ten bugs
npm run test:bugs -- coupon   # plant one bug
npm run shop                  # open the shop on http://localhost:4300
```

Playwright starts and stops the shop by itself.

## How it is built

```
shop/            the shop: Node, SQLite, no dependencies
tests/api/       requests against the API, and checks in the database
tests/ui/        browser tests
tests/support/   customers, database access, page objects, fixtures
scripts/         planted bugs, and the number in the badge
```

- **Every test gets its own customer.** Tests run in parallel and never share a cart, an account or an order.
- **The API prepares, the browser checks.** A cart test puts products in the cart with one request and opens the page. Only the sign-in tests use the sign-in form.
- **No fixed waits.** Tests wait for what the user would see.
- **No retries.** A test that needs a second try has a problem, and a retry would hide it.
- **Page objects hold locators and actions.** What should happen stays in the test, where the reader looks for it.
- **Locators use roles and labels**, so a control without a name for screen readers fails a test.

## CI

[One workflow](.github/workflows/tests.yml) runs on every push and pull request, and every day at 08:00 in Islamabad. It checks types and lint, runs the tests per browser side by side, plants the ten bugs, and publishes the report. When a test fails, the report contains a screenshot and a trace that replays the test step by step.
