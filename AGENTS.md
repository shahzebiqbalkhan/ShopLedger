# ShopLedger Agent Notes

## Stack

- Node.js server using Express 4 and body-parser, as declared in `package.json`.
- Browser UI is static HTML, CSS, and JavaScript under `public/`.
- Application records are stored in `data/db.json` as JSON through `lib/store.js`.

## Module map

- `routes/customers.js` — customer listing and Khata settlement endpoint.
- `routes/orders.js` — order listing, lookup, creation, and cancellation endpoints.
- `routes/products.js` — product and active coupon listing endpoints.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.
- `lib/coupons.js` — coupon normalization, lookup, validation, discount calculation, and active coupon listing.
- `lib/dates.js` — current date, date-key normalization, and fiscal-year helper functions.
- `lib/inventory.js` — product lookup, sellable stock, stock checks, reservation, release, and summary.
- `lib/invoice.js` — printable invoice figures and HTML rendering.
- `lib/ledger.js` — customer lookup/listing, Khata debit/reversal, and settlement recording.
- `lib/orders.js` — order creation, lookup, cancellation, and filtered listing.
- `lib/pricing.js` — subtotal, discount delegation, and order total computation.
- `lib/reports.js` — dashboard summary and GST reconciliation.
- `lib/store.js` — read and write the JSON database and append audit entries.
- `lib/tax.js` — GST rate lookup, slab percentage, and CGST/SGST split.

## Commands

- Start the app: `npm start` (runs `node server.js`; default port is 3000).
- Run tests: `node --test` (uses Node's built-in test runner; no test files are currently present).

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

Invoice total and GST breakdown do not match what the customer was billed. Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
