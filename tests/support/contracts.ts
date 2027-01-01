import { expect, type APIResponse } from "@playwright/test"
import Ajv, { type JSONSchemaType, type ValidateFunction } from "ajv"

export type Region = { id: string; name: string; currency_code: string }
type Price = { calculated_amount: number; currency_code: string }
type Variant = { id: string; sku: string | null }
export type PricedVariant = Variant & { calculated_price: Price | null }
type Product = { id: string; title: string; handle: string; variants: Variant[] }
export type PricedProduct = Omit<Product, "variants"> & { variants: PricedVariant[] }
type Pagination = { count: number; limit: number; offset: number }
export type LineItem = { id: string; variant_id: string | null; variant_sku: string | null; quantity: number; unit_price: number }
export type Cart = { id: string; region_id: string | null; currency_code: string; items: LineItem[]; subtotal: number; total: number }
type RemovedLineItem = { id: string; object: "line-item"; deleted: true; parent: Cart }
type StoreError = { type: string; message: string }

const ajv = new Ajv({ allErrors: true, strict: true })
const text = { type: "string", minLength: 1 } as const
const currency = { type: "string", pattern: "^[a-z]{3}$" } as const
const nullableString = { anyOf: [{ type: "string" }, { type: "null", nullable: true }] } as const
const nonNegativeInteger = { type: "integer", minimum: 0 } as const
const pagination = { count: nonNegativeInteger, limit: nonNegativeInteger, offset: nonNegativeInteger }

const region: JSONSchemaType<Region> = {
  type: "object",
  properties: { id: text, name: text, currency_code: currency },
  required: ["id", "name", "currency_code"],
}

const variantFields = { id: text, sku: nullableString }
const variant: JSONSchemaType<Variant> = {
  type: "object",
  properties: variantFields,
  required: ["id", "sku"],
}

const price: JSONSchemaType<Price> = {
  type: "object",
  properties: { calculated_amount: { type: "number" }, currency_code: currency },
  required: ["calculated_amount", "currency_code"],
}

const pricedVariant: JSONSchemaType<PricedVariant> = {
  type: "object",
  properties: { ...variantFields, calculated_price: { anyOf: [price, { type: "null", nullable: true }] } },
  required: ["id", "sku", "calculated_price"],
}

const productFields = { id: text, title: text, handle: text }
const product: JSONSchemaType<Product> = {
  type: "object",
  properties: { ...productFields, variants: { type: "array", items: variant } },
  required: ["id", "title", "handle", "variants"],
}

const pricedProduct: JSONSchemaType<PricedProduct> = {
  type: "object",
  properties: { ...productFields, variants: { type: "array", items: pricedVariant } },
  required: ["id", "title", "handle", "variants"],
}

const lineItem: JSONSchemaType<LineItem> = {
  type: "object",
  properties: {
    id: text,
    variant_id: nullableString,
    variant_sku: nullableString,
    quantity: { type: "number", exclusiveMinimum: 0 },
    unit_price: { type: "number" },
  },
  required: ["id", "variant_id", "variant_sku", "quantity", "unit_price"],
}

const cart: JSONSchemaType<Cart> = {
  type: "object",
  properties: {
    id: text,
    region_id: nullableString,
    currency_code: currency,
    items: { type: "array", items: lineItem },
    subtotal: { type: "number" },
    total: { type: "number" },
  },
  required: ["id", "region_id", "currency_code", "items", "subtotal", "total"],
}

export const responses = {
  regions: ajv.compile<Pagination & { regions: Region[] }>({
    type: "object",
    properties: { ...pagination, regions: { type: "array", items: region } },
    required: ["count", "limit", "offset", "regions"],
  }),
  pricedProducts: ajv.compile<Pagination & { products: PricedProduct[] }>({
    type: "object",
    properties: { ...pagination, products: { type: "array", items: pricedProduct } },
    required: ["count", "limit", "offset", "products"],
  }),
  product: ajv.compile<{ product: Product }>({
    type: "object",
    properties: { product },
    required: ["product"],
  }),
  cart: ajv.compile<{ cart: Cart }>({
    type: "object",
    properties: { cart },
    required: ["cart"],
  }),
  removedLineItem: ajv.compile<RemovedLineItem>({
    type: "object",
    properties: { id: text, object: { type: "string", const: "line-item" }, deleted: { type: "boolean", const: true }, parent: cart },
    required: ["id", "object", "deleted", "parent"],
  }),
  error: ajv.compile<StoreError>({
    type: "object",
    properties: { type: text, message: text },
    required: ["type", "message"],
  }),
}

export async function readJson<T>(response: APIResponse, validate: ValidateFunction<T>, status = 200): Promise<T> {
  expect(response.status(), `HTTP status from ${response.url()}`).toBe(status)
  expect(response.headers()["content-type"]).toContain("application/json")
  const body: unknown = await response.json()
  if (!validate(body)) {
    const errors = ajv.errorsText(validate.errors, { separator: "\n", dataVar: "response" })
    throw new Error(`JSON Schema validation failed for ${response.url()}\n${errors}`)
  }
  return body
}
