# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js/Express point-of-sale application. `server.js` wires the app and routers; `config.js` holds shop, tax, inventory, and coupon settings. HTTP handlers live in `routes/` (`orders.js`, `products.js`, `customers.js`, `reports.js`), while business logic is split across `lib/` (pricing, tax, coupons, inventory, orders, ledger, reports, invoices, dates, and JSON storage). The browser UI and assets are in `public/`. `data/db.json` is the file-backed application data. `docs/` contains the architecture diagram. There is no test directory or test suite currently.

## Build, Test, and Development Commands

- `npm start` launches the Express server on port 3000 by default; set `PORT` to override it.
- `npm test` currently prints “Error: no test specified” and exits unsuccessfully. Do not treat it as a working test suite.
- Dependencies are declared in `package.json`; no build or lint command is configured.

## Coding Style & Naming Conventions

Follow the existing CommonJS style (`require`, `module.exports`), using `var`, single quotes, semicolons, and two-space indentation. Keep route handlers in the matching `routes/*.js` file and reusable business rules in `lib/*.js`. Use lower camel case for functions and variables, and descriptive route and module names (for example, `computeTotals` in `lib/pricing.js`). No formatter or linter configuration is present.

## Testing Guidelines

There is no configured framework, coverage target, or test naming convention. If adding tests, first propose a lightweight framework and add repeatable checks around the affected business logic. Prioritize checkout totals, HSN GST slabs, coupon limits, stock checks, khata balances, cancellation, and invoice reconciliation. Do not claim tests passed unless runnable tests exist and were run.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so repository-specific commit conventions could not be confirmed. Use a short imperative commit subject, such as `Align invoice totals with checkout`. Pull requests should describe the behavior change, note data or configuration impacts, list validation performed, and include screenshots for visible UI changes. Link related issues when applicable.

## Security & Data Handling

`data/db.json` is mutable application state, not disposable test data. Avoid committing real customer or sales information. Configuration currently includes an admin export key; move secrets to environment-backed configuration before deployment and validate all request data at API boundaries.
