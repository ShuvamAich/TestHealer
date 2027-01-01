import { randomUUID } from "node:crypto"
import type { APIRequestContext } from "@playwright/test"
import { readJson, responses } from "../support/contracts"
import apiKeyFixture from "./admin/api-keys/fixtures.json"
import productFixture from "./admin/products/fixtures.json"
import subscriptionFixture from "./admin/workflows-executions/fixtures.json"
import auth from "./auth/defaults.json"
import defaults from "./defaults.json"
import cartFixtures from "./store/cart/fixtures.json"
import type { Endpoint, EndpointCase, JsonBody, JsonValue, Method, Service } from "./endpoint-case"
import { readRuntimeData } from "./runtime"

type Resource = { id: string; lineId?: string; variantId?: string }
type Values = Record<string, string>
type Runtime = ReturnType<typeof readRuntimeData>

function render(text: string, values: Values) {
  return text.replace(/\{\{([\w.-]+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Unknown test data reference ${key}`)
    return values[key]
  })
}

function renderValue(value: JsonValue, values: Values): JsonValue {
  if (typeof value === "string") return render(value, values)
  if (Array.isArray(value)) return value.map((entry) => renderValue(entry, values))
  if (value && typeof value === "object") return renderBody(value, values)
  return value
}

function renderBody(body: JsonBody, values: Values): JsonBody {
  return Object.fromEntries(Object.entries(body).map(([key, value]) => [key, renderValue(value, values)]))
}

function renderStrings(fields: Record<string, string> | undefined, values: Values) {
  return fields && Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, render(value, values)]))
}

function adminHeaders(runtime: Runtime) {
  return { authorization: `Bearer ${runtime.adminToken}` }
}

async function postAdminFixture(request: APIRequestContext, runtime: Runtime, path: string, data?: JsonBody) {
  const response = await request.post(new URL(path, runtime.baseURLs.medusa).href, {
    headers: adminHeaders(runtime), data, maxRedirects: 0,
  })
  try {
    if (response.status() !== 200) throw new Error(`Fixture ${path} returned HTTP ${response.status()}`)
    return await response.json()
  } finally {
    await response.dispose()
  }
}

async function createFixture(request: APIRequestContext, fixture: EndpointCase["fixture"], runtime: Runtime, values: Values): Promise<Resource | undefined> {
  switch (fixture) {
    case "cart":
    case "cart-with-item": {
      const response = await request.post(new URL("/store/carts", runtime.baseURLs.medusa).href, {
        headers: { "x-publishable-api-key": runtime.publishableKey },
        data: renderBody(cartFixtures[fixture], values),
        maxRedirects: 0,
      })
      try {
        const { cart } = await readJson(response, responses.cart)
        const lineId = cart.items[0]?.id
        if (fixture === "cart-with-item" && !lineId) throw new Error("Cart fixture did not contain its seeded line item")
        return { id: cart.id, lineId }
      } finally {
        await response.dispose()
      }
    }
    case "product-with-variant": {
      const { product } = await postAdminFixture(request, runtime, "/admin/products", renderBody(productFixture, values))
      return { id: product.id, variantId: product.variants[0]?.id }
    }
    case "publishable-api-key": {
      const { api_key } = await postAdminFixture(request, runtime, "/admin/api-keys", renderBody(apiKeyFixture, values))
      return { id: api_key.id }
    }
    case "admin-session":
      await postAdminFixture(request, runtime, "/auth/session")
  }
}

export async function prepareEndpoint(request: APIRequestContext, service: Service, method: Method, scenario: EndpointCase) {
  const runtime = readRuntimeData()
  const values: Values = {
    ...defaults,
    adminActor: auth.adminActor,
    provider: auth.provider,
    unregisteredEmail: auth.unregisteredEmail,
    adminEmail: runtime.adminEmail,
    adminPassword: runtime.adminPassword,
    uniqueId: randomUUID(),
  }
  for (const [resource, id] of Object.entries(runtime.seed)) values[`seed.${resource}`] = id

  const resource = await createFixture(request, scenario.fixture, runtime, values)
  const [, , category] = scenario.path.split("/")
  const seededId = method === "GET" ? runtime.seed[category] : undefined
  const stream = scenario.path.endsWith("/subscribe") ? {
    workflow: subscriptionFixture.workflow,
    transaction: `testhealer_${randomUUID()}`,
    input: subscriptionFixture.input,
  } : undefined
  const pathParameters: Record<string, string | undefined> = {
    actor_type: auth.customerActor,
    auth_provider: auth.provider,
    code: category === "currencies" ? defaults.currencyCode : defaults.missingCode,
    countryCode: defaults.countryCode,
    handle: defaults.productHandle,
    id: resource?.id ?? (category === "fulfillment-providers" ? defaults.fulfillmentProvider : seededId),
    items: `${runtime.seed["product-variants"]}:1`,
    provider: defaults.missingPaymentProvider,
    line_id: resource?.lineId,
    variant_id: resource?.variantId ?? (method === "GET" && category === "products" ? runtime.seed["product-variants"] : undefined),
    workflow_id: stream?.workflow,
    transaction_id: stream?.transaction,
    ...renderStrings(scenario.pathParameters, values),
  }
  const path = scenario.path.replace(/:(\w+)/g, (_, name: string) => encodeURIComponent(pathParameters[name] ?? defaults.missingResourceId))

  const headers: Record<string, string> = {}
  if (service === "medusa") {
    if (path.startsWith("/store/")) headers["x-publishable-api-key"] = runtime.publishableKey
    if (/^\/(admin|auth|cloud)\//.test(path) && scenario.auth !== "anonymous" && scenario.fixture !== "admin-session") {
      Object.assign(headers, adminHeaders(runtime))
    }
  }

  const form = renderStrings(scenario.form, values)
  const body = scenario.body === undefined && !["GET", "HEAD", "OPTIONS"].includes(method) ? {} : scenario.body
  const endpoint: Endpoint = [service, method, scenario.path]
  return {
    endpoint,
    expected: scenario.expected,
    url: new URL(path, runtime.baseURLs[service]).href,
    headers,
    data: !form && body ? renderBody(body, values) : undefined,
    query: renderStrings(scenario.query, values),
    form,
    stream,
  }
}

export type PreparedEndpoint = Awaited<ReturnType<typeof prepareEndpoint>>
