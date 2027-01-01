# Playwright API endpoint tests

This suite covers the 488 Medusa 2.25.9 operations and 25 Next.js storefront
operations in the [API catalog](../Docs/Medusa_API_Catalog.md). Each check
asserts the HTTP status first, then the media type and JSON response shape
using Ajv where applicable. Login also has cases for valid and invalid
credentials, missing input, and authorization with the issued token.

## Suite structure and test data

- `api/auth/`, `api/store/`, `api/admin/`, and `api/storefront/` contain
  method-specific specs arranged by API resource. Examples include
  `api/auth/login.post.spec.ts` and `api/store/cart/line-items.post.spec.ts`.
- `test-data-factory/` mirrors the resource folders. Each `requests.json`
  contains scenario titles, request data, and expected responses for that
  resource. Dedicated JSON files describe login variations and reusable fixtures.
- Each `test.describe` declares its prepared request with `let`. Its
  `beforeEach` builds the request data and creates any mutable resources for
  that case. Playwright provides an isolated request context per test.
- Runtime Base URLs, the publishable key, the admin token, and credentials come
  from the isolated environment. Session cookies stay in the test's request
  context. JSON files contain synthetic data and runtime placeholders. Supply
  local connection credentials through `tests/.env` or CI secrets.

Gift Cards can be covered when Medusa's Loyalty plugin provides those routes.
[Medusa Gift Cards API reference](https://docs.medusajs.com/api/admin/gift-cards/list-orders)

Tests use seeded identifiers and valid request bodies where available. Cases
requiring unavailable integrations or business state use explicit validation,
authorization, or not-found expectations. A server error fails the check.
Fixtures provision independent carts and other mutable resources when needed.
The two server-sent event endpoints use a sandbox event to make the stream
headers observable, then close the connection.

## Run locally

Use the Node.js version required by the starter (22.23.4 or newer), pnpm 10.11.1,
and a development PostgreSQL server. The PostgreSQL role needs `CREATEDB` for
the temporary databases. Set `TESTHEALER_TEST_DATABASE_URL` in the environment
or copy `.env.example` to `.env` and set the connection URL there. Use an existing
maintenance database such as `postgres` in that URL.

From the repository root, install the locked application and test dependencies.

```sh
cd application
corepack pnpm install --frozen-lockfile
cd ../tests
corepack pnpm install --frozen-lockfile
```

From `tests/`, run the suite or select a resource or scenario.

```sh
corepack pnpm test:api
corepack pnpm test:api api/auth/login.post.spec.ts
corepack pnpm test:api api/store/cart
corepack pnpm test:api --grep 'POST with no request body'
corepack pnpm typecheck
```

Each run provisions a database with a unique `testhealer_api_` name and starts
its own Medusa and Next.js processes on loopback ports. Teardown shuts down both
processes and removes the run's database, storefront copy, and generated
exports. The development applications retain their own data and configuration.

## Reports and coverage

- Open `tests/playwright-report/<run-id>/folders.html` to browse the results by
  resource folder and spec file. Folders with failures are expanded initially.
  Each test links to its details in the standard Playwright report.
- The standard HTML report is `tests/playwright-report/<run-id>/index.html`.
- JSON reports are in `tests/test-results/<run-id>/results.json`.
- Contract failures identify the method and path, HTTP status, and media type.
  Ajv errors identify the affected JSON paths.
- Raw traces are disabled for this suite because authenticated requests carry an
  admin token. Failure attachments contain endpoint metadata.

When routes change, update the resource's spec, its JSON cases, and the API
catalog together.

## Known Medusa responses

Medusa 2.25.9 has returned HTTP 500 when the claim or exchange is missing on
`DELETE /admin/claims/:id/inbound/items/:action_id` and
`DELETE /admin/exchanges/:id/inbound/items/:action_id`. Both checks require
HTTP 404 and remain active so the report exposes the server errors.
