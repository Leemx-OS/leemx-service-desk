# Fieldwork — LEEMX Service Desk

Independent AI-assisted LEEMX Studio engineering project. A working local website and business application for a fictional brand, not paid client work. No real payments, shipping, appointments or personal information.

## Start locally

Node.js 22.13 or later is required for built-in SQLite. No npm packages or external accounts are required.

```sh
npm test
npm start
```

Open http://127.0.0.1:8789. Set the environment variable STAFF_PASSWORD to a unique password of at least 12 characters before starting to enable staff login. On PowerShell: `$env:STAFF_PASSWORD = 'replace-with-your-own-long-password'`. Never commit a real password. PORT and DB_PATH are optional environment variables. SQLite is initialized automatically.

## Features

- Service catalogue and indicative estimator, quote-only requests and optional weekday booking.
- Database-backed slot conflict prevention, private request lookup, staff pipeline and quotations with VAT.
- Password-gated staff actions; current UI supports a single quote line per quote, while the domain supports multiple.
- Eight automated domain tests for calculations, scheduling, access and transitions.

## Architecture

Browser HTML/CSS/JavaScript → Node HTTP routes → domain validation and transactions → SQLite. Source is separated into server and domain modules. Test suite uses in-memory databases and GitHub Actions.

## Scope and limitations

Loopback-only application for local evaluation. Staff access uses a server-side in-memory session and an environment-configured password. Public-facing deployment requires a proper identity provider, rate limiting, TLS, secure cookies, durable database hosting and further integration/security testing. Do not expose the local port to the internet. All data is illustrative and must not contain real customer details. No automated communication or external payments. The current implementation has not been verified in a live public production environment. This standalone implementation is separate from the earlier unfinished Lovable build; no Lovable credentials or environment files are included.

## Hosted portfolio evaluation

The showcase/ directory connects to the LEEMX portfolio RPC in Supabase using a browser-generated 256-bit capability and row policies to separate visitors. Sample management is not production staff authentication; it controls only your browser's fictional workspace. Use no real personal information. Data is bounded to 20 sample records and a 1,024-slot pool per application, so collisions and capacity limits are possible. Clearing browser storage loses access. Public abuse resistance, retention and full production identity require additional work. The original local SQLite application remains unchanged. Netlify builds with npm test and a JavaScript syntax check. Live deployment and browser acceptance tests remain separate release gates.

### Hosted evaluation improvements

The hosted Fieldwork UI includes a multi-line quotation editor (up to ten line items), robust decoding of object/string cloud quotations, booking availability race protection, submission lock, masked private codes, a searchable status-filtered operations workspace, metrics and formula-safe CSV export. The sample values are workflow totals, not real commercial revenue. The hero uses illustrative Unsplash photography with an SVG fallback. Tests cover quote parsing, arithmetic, filtering and exports; full browser and live deployment checks remain outstanding.

The hosted Fieldwork brand uses deep navy, warm stone and restrained brass accents with a service-oriented sans-serif visual system, distinct from the Atelier storefront. This styling revision preserves the existing database and workflow code.
