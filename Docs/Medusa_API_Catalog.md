# TestHealer API catalog

Medusa `2.25.9` at `http://localhost:9000` exposes 488 HTTP method and path combinations under the current configuration. This inventory uses Medusa’s route loader with the installed backend, enabled modules, plugins, and project routes. A registered route can still require permissions, seeded data, or a configured provider.

| API | Operations | Access |
|---|---:|---|
| Store | 56 | Supply the publishable key as `x-publishable-api-key`. Customer-owned operations also require the appropriate customer identity. |
| Admin | 408 | Most routes require an admin token or session. Some routes also accept an authorized secret API key. |
| Auth | 20 | Login, registration, sessions, and verification. Requirements depend on the operation. |
| Health, payment hooks, and Cloud | 4 | Health is public. Payment and Cloud routes depend on the relevant integrations. |

A leading colon marks a path parameter. Operation counts cover explicit HTTP methods, excluding automatic framework responses to `HEAD` and `OPTIONS`.

## Store API

Catalogue and search, regions and currencies, carts and promotions, shipping and tax calculations, payment setup, customers, orders, and returns. [Medusa Store API reference](https://docs.medusajs.com/api/store/)

| Methods | Path |
|---|---|
| `POST` | `/store/carts` |
| `GET`, `POST` | `/store/carts/:id` |
| `POST` | `/store/carts/:id/complete` |
| `POST` | `/store/carts/:id/customer` |
| `POST` | `/store/carts/:id/line-items` |
| `POST`, `DELETE` | `/store/carts/:id/line-items/:line_id` |
| `POST`, `DELETE` | `/store/carts/:id/promotions` |
| `POST` | `/store/carts/:id/shipping-methods` |
| `POST` | `/store/carts/:id/taxes` |
| `GET` | `/store/collections` |
| `GET` | `/store/collections/:id` |
| `GET` | `/store/currencies` |
| `GET` | `/store/currencies/:code` |
| `GET` | `/store/custom` (starter health-style route) |
| `POST` | `/store/customers` |
| `GET`, `POST` | `/store/customers/me` |
| `GET`, `POST` | `/store/customers/me/addresses` |
| `GET`, `POST`, `DELETE` | `/store/customers/me/addresses/:address_id` |
| `GET` | `/store/locales` |
| `GET` | `/store/orders` |
| `GET` | `/store/orders/:id` |
| `POST` | `/store/orders/:id/transfer/accept` |
| `POST` | `/store/orders/:id/transfer/cancel` |
| `POST` | `/store/orders/:id/transfer/decline` |
| `POST` | `/store/orders/:id/transfer/request` |
| `POST` | `/store/payment-collections` |
| `POST` | `/store/payment-collections/:id/payment-sessions` |
| `POST` | `/store/payment-collections/:id/payment-sessions/:session_id` |
| `GET` | `/store/payment-providers` |
| `GET` | `/store/product-categories` |
| `GET` | `/store/product-categories/:id` |
| `GET` | `/store/product-options` |
| `GET` | `/store/product-options/:id` |
| `GET` | `/store/product-tags` |
| `GET` | `/store/product-tags/:id` |
| `GET` | `/store/product-types` |
| `GET` | `/store/product-types/:id` |
| `GET` | `/store/product-variants` |
| `GET` | `/store/product-variants/:id` |
| `GET` | `/store/products` |
| `GET` | `/store/products/:id` |
| `GET` | `/store/regions` |
| `GET` | `/store/regions/:id` |
| `GET` | `/store/return-reasons` |
| `GET` | `/store/return-reasons/:id` |
| `POST` | `/store/returns` |
| `POST` | `/store/search` |
| `GET` | `/store/shipping-options` |
| `POST` | `/store/shipping-options/:id/calculate` |

## Admin API

Management endpoints for products, inventory, promotions, customers, orders, fulfillment, configuration, and more. `GET /admin/feature-flags` and `POST /admin/invites/accept` opt out of the default Admin authentication middleware. Invite acceptance still requires its invite token. [Medusa Admin API reference](https://docs.medusajs.com/api/admin/)

| Methods | Path |
|---|---|
| `GET`, `POST` | `/admin/api-keys` |
| `GET`, `POST`, `DELETE` | `/admin/api-keys/:id` |
| `POST` | `/admin/api-keys/:id/revoke` |
| `POST` | `/admin/api-keys/:id/sales-channels` |
| `GET`, `POST` | `/admin/campaigns` |
| `GET`, `POST`, `DELETE` | `/admin/campaigns/:id` |
| `POST` | `/admin/campaigns/:id/promotions` |
| `GET`, `POST` | `/admin/claims` |
| `GET` | `/admin/claims/:id` |
| `POST` | `/admin/claims/:id/cancel` |
| `POST` | `/admin/claims/:id/claim-items` |
| `POST`, `DELETE` | `/admin/claims/:id/claim-items/:action_id` |
| `POST` | `/admin/claims/:id/inbound/items` |
| `POST`, `DELETE` | `/admin/claims/:id/inbound/items/:action_id` |
| `POST` | `/admin/claims/:id/inbound/shipping-method` |
| `POST`, `DELETE` | `/admin/claims/:id/inbound/shipping-method/:action_id` |
| `POST` | `/admin/claims/:id/outbound/items` |
| `POST`, `DELETE` | `/admin/claims/:id/outbound/items/:action_id` |
| `POST` | `/admin/claims/:id/outbound/shipping-method` |
| `POST`, `DELETE` | `/admin/claims/:id/outbound/shipping-method/:action_id` |
| `POST`, `DELETE` | `/admin/claims/:id/request` |
| `GET`, `POST` | `/admin/cloud/announcement-preferences` |
| `GET` | `/admin/cloud/announcements` |
| `GET`, `POST` | `/admin/collections` |
| `GET`, `POST`, `DELETE` | `/admin/collections/:id` |
| `POST` | `/admin/collections/:id/products` |
| `GET` | `/admin/currencies` |
| `GET` | `/admin/currencies/:code` |
| `GET` | `/admin/custom` (starter health-style route) |
| `GET`, `POST` | `/admin/customer-groups` |
| `GET`, `POST`, `DELETE` | `/admin/customer-groups/:id` |
| `POST` | `/admin/customer-groups/:id/customers` |
| `GET`, `POST` | `/admin/customers` |
| `GET`, `POST`, `DELETE` | `/admin/customers/:id` |
| `GET`, `POST` | `/admin/customers/:id/addresses` |
| `GET`, `POST`, `DELETE` | `/admin/customers/:id/addresses/:address_id` |
| `POST` | `/admin/customers/:id/customer-groups` |
| `POST` | `/admin/customers/export` |
| `GET`, `POST` | `/admin/draft-orders` |
| `GET`, `POST`, `DELETE` | `/admin/draft-orders/:id` |
| `POST` | `/admin/draft-orders/:id/convert-to-order` |
| `POST`, `DELETE` | `/admin/draft-orders/:id/edit` |
| `POST` | `/admin/draft-orders/:id/edit/confirm` |
| `POST` | `/admin/draft-orders/:id/edit/items` |
| `POST`, `DELETE` | `/admin/draft-orders/:id/edit/items/:action_id` |
| `POST` | `/admin/draft-orders/:id/edit/items/item/:item_id` |
| `POST`, `DELETE` | `/admin/draft-orders/:id/edit/promotions` |
| `POST` | `/admin/draft-orders/:id/edit/request` |
| `POST` | `/admin/draft-orders/:id/edit/shipping-methods` |
| `POST`, `DELETE` | `/admin/draft-orders/:id/edit/shipping-methods/:action_id` |
| `POST`, `DELETE` | `/admin/draft-orders/:id/edit/shipping-methods/method/:method_id` |
| `GET` | `/admin/events/delivered` |
| `GET` | `/admin/events/delivered/:id` |
| `GET` | `/admin/events/delivered/:id/payload` |
| `GET` | `/admin/events/failed` |
| `GET` | `/admin/events/failed/:id` |
| `GET` | `/admin/events/failed/:id/payload` |
| `POST` | `/admin/events/failed/discard` |
| `POST` | `/admin/events/failed/retry` |
| `POST` | `/admin/events/failed/retry/preview` |
| `GET` | `/admin/events/queue` |
| `GET` | `/admin/events/subscribers` |
| `GET` | `/admin/events/summary` |
| `GET`, `POST` | `/admin/exchanges` |
| `GET` | `/admin/exchanges/:id` |
| `POST` | `/admin/exchanges/:id/cancel` |
| `POST` | `/admin/exchanges/:id/inbound/items` |
| `POST`, `DELETE` | `/admin/exchanges/:id/inbound/items/:action_id` |
| `POST` | `/admin/exchanges/:id/inbound/shipping-method` |
| `POST`, `DELETE` | `/admin/exchanges/:id/inbound/shipping-method/:action_id` |
| `POST` | `/admin/exchanges/:id/outbound/items` |
| `POST`, `DELETE` | `/admin/exchanges/:id/outbound/items/:action_id` |
| `POST` | `/admin/exchanges/:id/outbound/shipping-method` |
| `POST`, `DELETE` | `/admin/exchanges/:id/outbound/shipping-method/:action_id` |
| `POST`, `DELETE` | `/admin/exchanges/:id/request` |
| `GET` | `/admin/feature-flags` |
| `GET` | `/admin/fulfillment-providers` |
| `GET` | `/admin/fulfillment-providers/:id/options` |
| `DELETE` | `/admin/fulfillment-sets/:id` |
| `POST` | `/admin/fulfillment-sets/:id/service-zones` |
| `GET`, `POST`, `DELETE` | `/admin/fulfillment-sets/:id/service-zones/:zone_id` |
| `POST` | `/admin/fulfillments` |
| `POST` | `/admin/fulfillments/:id/cancel` |
| `POST` | `/admin/fulfillments/:id/shipment` |
| `GET` | `/admin/index/details` |
| `POST` | `/admin/index/sync` |
| `GET`, `POST` | `/admin/inventory-items` |
| `GET`, `POST`, `DELETE` | `/admin/inventory-items/:id` |
| `GET`, `POST` | `/admin/inventory-items/:id/location-levels` |
| `POST`, `DELETE` | `/admin/inventory-items/:id/location-levels/:location_id` |
| `POST` | `/admin/inventory-items/:id/location-levels/batch` |
| `POST` | `/admin/inventory-items/export` |
| `POST` | `/admin/inventory-items/location-levels/batch` |
| `GET`, `POST` | `/admin/invites` |
| `GET`, `DELETE` | `/admin/invites/:id` |
| `POST` | `/admin/invites/:id/resend` |
| `POST` | `/admin/invites/accept` |
| `GET`, `POST`, `DELETE` | `/admin/layouts/:zone/configuration` |
| `GET` | `/admin/layouts/configurations` |
| `GET` | `/admin/locales` |
| `GET` | `/admin/locales/:code` |
| `GET` | `/admin/modules` |
| `GET` | `/admin/notifications` |
| `GET` | `/admin/notifications/:id` |
| `POST` | `/admin/order-changes/:id` |
| `POST` | `/admin/order-edits` |
| `DELETE` | `/admin/order-edits/:id` |
| `POST` | `/admin/order-edits/:id/confirm` |
| `POST` | `/admin/order-edits/:id/items` |
| `POST`, `DELETE` | `/admin/order-edits/:id/items/:action_id` |
| `POST` | `/admin/order-edits/:id/items/item/:item_id` |
| `POST` | `/admin/order-edits/:id/request` |
| `POST` | `/admin/order-edits/:id/shipping-method` |
| `POST`, `DELETE` | `/admin/order-edits/:id/shipping-method/:action_id` |
| `GET` | `/admin/orders` |
| `GET`, `POST` | `/admin/orders/:id` |
| `POST` | `/admin/orders/:id/archive` |
| `POST` | `/admin/orders/:id/cancel` |
| `GET` | `/admin/orders/:id/changes` |
| `POST` | `/admin/orders/:id/complete` |
| `POST` | `/admin/orders/:id/credit-lines` |
| `POST` | `/admin/orders/:id/fulfillments` |
| `POST` | `/admin/orders/:id/fulfillments/:fulfillment_id/cancel` |
| `POST` | `/admin/orders/:id/fulfillments/:fulfillment_id/mark-as-delivered` |
| `POST` | `/admin/orders/:id/fulfillments/:fulfillment_id/shipments` |
| `GET` | `/admin/orders/:id/line-items` |
| `POST` | `/admin/orders/:id/payment-sessions/authorize` |
| `GET` | `/admin/orders/:id/preview` |
| `GET` | `/admin/orders/:id/shipping-options` |
| `POST` | `/admin/orders/:id/transfer` |
| `POST` | `/admin/orders/:id/transfer/cancel` |
| `POST` | `/admin/orders/:id/transfer/guest` |
| `POST` | `/admin/orders/export` |
| `POST` | `/admin/payment-collections` |
| `DELETE` | `/admin/payment-collections/:id` |
| `POST` | `/admin/payment-collections/:id/mark-as-paid` |
| `POST` | `/admin/payment-collections/:id/payment-sessions` |
| `GET` | `/admin/payments` |
| `GET` | `/admin/payments/:id` |
| `POST` | `/admin/payments/:id/capture` |
| `POST` | `/admin/payments/:id/refund` |
| `GET` | `/admin/payments/payment-providers` |
| `GET` | `/admin/plugins` |
| `GET`, `POST` | `/admin/price-lists` |
| `GET`, `POST`, `DELETE` | `/admin/price-lists/:id` |
| `GET` | `/admin/price-lists/:id/prices` |
| `POST` | `/admin/price-lists/:id/prices/batch` |
| `POST` | `/admin/price-lists/:id/products` |
| `GET`, `POST` | `/admin/price-preferences` |
| `GET`, `POST`, `DELETE` | `/admin/price-preferences/:id` |
| `GET`, `POST` | `/admin/product-categories` |
| `GET`, `POST`, `DELETE` | `/admin/product-categories/:id` |
| `POST` | `/admin/product-categories/:id/products` |
| `GET`, `POST` | `/admin/product-options` |
| `GET`, `POST`, `DELETE` | `/admin/product-options/:id` |
| `GET` | `/admin/product-options/:id/values` |
| `GET`, `POST`, `DELETE` | `/admin/product-options/:id/values/:value_id` |
| `GET`, `POST` | `/admin/product-tags` |
| `GET`, `POST`, `DELETE` | `/admin/product-tags/:id` |
| `GET`, `POST` | `/admin/product-types` |
| `GET`, `POST`, `DELETE` | `/admin/product-types/:id` |
| `GET` | `/admin/product-variants` |
| `GET`, `POST` | `/admin/products` |
| `GET`, `POST`, `DELETE` | `/admin/products/:id` |
| `POST` | `/admin/products/:id/images/:image_id/variants/batch` |
| `GET` | `/admin/products/:id/options` |
| `POST` | `/admin/products/:id/options/batch` |
| `GET`, `POST` | `/admin/products/:id/variants` |
| `GET`, `POST`, `DELETE` | `/admin/products/:id/variants/:variant_id` |
| `GET` | `/admin/products/:id/variants/:variant_id/images` |
| `POST` | `/admin/products/:id/variants/:variant_id/images/batch` |
| `POST` | `/admin/products/:id/variants/:variant_id/inventory-items` |
| `POST`, `DELETE` | `/admin/products/:id/variants/:variant_id/inventory-items/:inventory_item_id` |
| `POST` | `/admin/products/:id/variants/batch` |
| `POST` | `/admin/products/:id/variants/inventory-items/batch` |
| `POST` | `/admin/products/batch` |
| `POST` | `/admin/products/export` |
| `POST` | `/admin/products/import` |
| `POST` | `/admin/products/import/:transaction_id/confirm` |
| `POST` | `/admin/products/imports` |
| `POST` | `/admin/products/imports/:transaction_id/confirm` |
| `GET`, `POST` | `/admin/promotions` |
| `GET`, `POST`, `DELETE` | `/admin/promotions/:id` |
| `GET` | `/admin/promotions/:id/:rule_type` |
| `POST` | `/admin/promotions/:id/buy-rules/batch` |
| `POST` | `/admin/promotions/:id/rules/batch` |
| `POST` | `/admin/promotions/:id/target-rules/batch` |
| `GET` | `/admin/promotions/rule-attribute-options/:rule_type` |
| `GET` | `/admin/promotions/rule-value-options/:rule_type/:rule_attribute_id` |
| `GET`, `POST` | `/admin/property-labels` |
| `GET`, `POST`, `DELETE` | `/admin/property-labels/:id` |
| `POST` | `/admin/property-labels/batch` |
| `GET`, `POST` | `/admin/refund-reasons` |
| `GET`, `POST`, `DELETE` | `/admin/refund-reasons/:id` |
| `GET`, `POST` | `/admin/regions` |
| `GET`, `POST`, `DELETE` | `/admin/regions/:id` |
| `GET`, `POST` | `/admin/reservations` |
| `GET`, `POST`, `DELETE` | `/admin/reservations/:id` |
| `GET`, `POST` | `/admin/return-reasons` |
| `GET`, `POST`, `DELETE` | `/admin/return-reasons/:id` |
| `GET`, `POST` | `/admin/returns` |
| `GET`, `POST` | `/admin/returns/:id` |
| `POST` | `/admin/returns/:id/cancel` |
| `POST` | `/admin/returns/:id/dismiss-items` |
| `POST`, `DELETE` | `/admin/returns/:id/dismiss-items/:action_id` |
| `POST`, `DELETE` | `/admin/returns/:id/receive` |
| `POST` | `/admin/returns/:id/receive-items` |
| `POST`, `DELETE` | `/admin/returns/:id/receive-items/:action_id` |
| `POST` | `/admin/returns/:id/receive/confirm` |
| `POST`, `DELETE` | `/admin/returns/:id/request` |
| `POST` | `/admin/returns/:id/request-items` |
| `POST`, `DELETE` | `/admin/returns/:id/request-items/:action_id` |
| `POST` | `/admin/returns/:id/shipping-method` |
| `POST`, `DELETE` | `/admin/returns/:id/shipping-method/:action_id` |
| `GET`, `POST` | `/admin/sales-channels` |
| `GET`, `POST`, `DELETE` | `/admin/sales-channels/:id` |
| `POST` | `/admin/sales-channels/:id/products` |
| `GET` | `/admin/search` |
| `GET` | `/admin/search-indexes` |
| `DELETE` | `/admin/search-indexes/:id` |
| `POST` | `/admin/search-indexes/:id/reindex` |
| `GET`, `POST` | `/admin/shipping-option-types` |
| `GET`, `POST`, `DELETE` | `/admin/shipping-option-types/:id` |
| `GET`, `POST` | `/admin/shipping-options` |
| `GET`, `POST`, `DELETE` | `/admin/shipping-options/:id` |
| `POST` | `/admin/shipping-options/:id/rules/batch` |
| `GET`, `POST` | `/admin/shipping-profiles` |
| `GET`, `POST`, `DELETE` | `/admin/shipping-profiles/:id` |
| `GET`, `POST` | `/admin/stock-locations` |
| `GET`, `POST`, `DELETE` | `/admin/stock-locations/:id` |
| `POST` | `/admin/stock-locations/:id/fulfillment-providers` |
| `POST` | `/admin/stock-locations/:id/fulfillment-sets` |
| `POST` | `/admin/stock-locations/:id/sales-channels` |
| `GET` | `/admin/stores` |
| `GET`, `POST` | `/admin/stores/:id` |
| `GET` | `/admin/tax-providers` |
| `GET`, `POST` | `/admin/tax-rates` |
| `GET`, `POST`, `DELETE` | `/admin/tax-rates/:id` |
| `POST` | `/admin/tax-rates/:id/rules` |
| `DELETE` | `/admin/tax-rates/:id/rules/:rule_id` |
| `GET`, `POST` | `/admin/tax-regions` |
| `GET`, `POST`, `DELETE` | `/admin/tax-regions/:id` |
| `GET` | `/admin/translations` |
| `POST` | `/admin/translations/batch` |
| `GET` | `/admin/translations/entities` |
| `GET` | `/admin/translations/settings` |
| `POST` | `/admin/translations/settings/batch` |
| `GET` | `/admin/translations/statistics` |
| `POST` | `/admin/uploads` |
| `GET`, `DELETE` | `/admin/uploads/:id` |
| `POST` | `/admin/uploads/presigned-urls` |
| `GET` | `/admin/users` |
| `GET`, `POST`, `DELETE` | `/admin/users/:id` |
| `GET` | `/admin/users/:id/auth-providers` |
| `POST` | `/admin/users/:id/reset-password` |
| `GET`, `POST` | `/admin/users/me` |
| `GET` | `/admin/views/:entity/columns` |
| `GET`, `POST` | `/admin/views/:entity/configurations` |
| `GET`, `POST`, `DELETE` | `/admin/views/:entity/configurations/:id` |
| `GET`, `POST` | `/admin/views/:entity/configurations/active` |
| `GET` | `/admin/views/entities` |
| `GET` | `/admin/workflows-executions` |
| `GET` | `/admin/workflows-executions/:id` |
| `GET` | `/admin/workflows-executions/:workflow_id/:transaction_id` |
| `GET` | `/admin/workflows-executions/:workflow_id/:transaction_id/subscribe` |
| `POST` | `/admin/workflows-executions/:workflow_id/cancel` |
| `POST` | `/admin/workflows-executions/:workflow_id/compensation/retry` |
| `POST` | `/admin/workflows-executions/:workflow_id/run` |
| `POST` | `/admin/workflows-executions/:workflow_id/steps/failure` |
| `POST` | `/admin/workflows-executions/:workflow_id/steps/success` |
| `GET` | `/admin/workflows-executions/:workflow_id/subscribe` |

## Auth API

The local backend reports `emailpass` for both the `customer` and `user` actor types. Use `POST /auth/customer/emailpass/register` to register an identity, then `POST /store/customers` to create the customer account. Use `POST /auth/customer/emailpass` or `POST /auth/user/emailpass` to sign in.

| Methods | Path |
|---|---|
| `GET`, `POST` | `/auth/:actor_type/:auth_provider` |
| `GET`, `POST` | `/auth/:actor_type/:auth_provider/callback` |
| `POST` | `/auth/:actor_type/:auth_provider/register` |
| `POST` | `/auth/:actor_type/:auth_provider/reset-password` |
| `POST` | `/auth/:actor_type/:auth_provider/update` |
| `GET` | `/auth/:actor_type/providers` |
| `POST` | `/auth/:auth_provider/user` |
| `POST` | `/auth/mfa/challenges/:id/verify` |
| `GET`, `POST` | `/auth/mfa/factors` |
| `DELETE` | `/auth/mfa/factors/:id` |
| `POST` | `/auth/mfa/factors/:id/verify` |
| `POST` | `/auth/mfa/recovery-codes` |
| `POST`, `DELETE` | `/auth/session` |
| `POST` | `/auth/token/refresh` |
| `POST` | `/auth/verification/confirm` |
| `POST` | `/auth/verification/request` |

## Health and integrations

| Methods | Path |
|---|---|
| `GET` | `/cloud/auth` |
| `POST` | `/cloud/auth/users` |
| `GET` | `/health` |
| `POST` | `/hooks/payment/:provider` |

## Next.js storefront endpoints

These run at `http://localhost:8000`. They cover Universal Commerce Protocol (UCP) discovery and commerce operations, MCP transport, payment return handling, and storefront routes that redirect or return machine-readable content. Some operations need valid commerce state or provider configuration.

| Methods | Path |
|---|---|
| `POST` | `/:countryCode/cart/add` |
| `GET` | `/:countryCode/cart/resume/:cartId` |
| `GET` | `/:countryCode/products/:handle.md` (rewrites to the product Markdown route) |
| `GET` | `/:countryCode/products/:handle/markdown` |
| `GET` | `/.well-known/ucp` |
| `GET` | `/api/payment-return` |
| `GET` | `/buy/:items` |
| `GET` | `/llms.txt` |
| `GET` | `/robots.txt` |
| `GET` | `/sitemap.xml` |
| `GET`, `POST` | `/ucp/mcp` (POST serves MCP JSON-RPC. GET explicitly returns 405) |
| `GET`, `POST` | `/ucp/v1` |
| `POST` | `/ucp/v1/cart` |
| `GET`, `PUT`, `DELETE` | `/ucp/v1/cart/:cartId` |
| `POST` | `/ucp/v1/catalog/lookup` |
| `POST` | `/ucp/v1/catalog/search` |
| `POST` | `/ucp/v1/checkout-sessions` |
| `GET`, `PUT` | `/ucp/v1/checkout-sessions/:id` |
| `POST` | `/ucp/v1/checkout-sessions/:id/cancel` |
| `POST` | `/ucp/v1/checkout-sessions/:id/complete` |

The regular product URL also rewrites to the Markdown route for requests whose `Accept` header is `text/markdown`.

## Local verification

Confirmed HTTP 200 for Medusa health, admin email/password authentication, the Store catalogue, both starter custom endpoints, the Admin draft-order list, and the two public storefront UCP discovery endpoints.

The [Playwright endpoint suite](../tests/README.md) runs one contract check for every method and path in this catalog.
