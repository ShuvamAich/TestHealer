import Ajv, { type SchemaObject, type ValidateFunction } from "ajv"
import { expect, type APIResponse } from "@playwright/test"
import { readJson, responses } from "./contracts"
import type { Endpoint, ExpectedResponse } from "../test-data-factory/endpoint-case"

const ajv = new Ajv({ allErrors: true, strict: true })
const shared = new Map<string, ValidateFunction>()
const detailed: Record<string, ValidateFunction> = {
  "GET /store/regions": responses.regions,
  "GET /store/products": responses.pricedProducts,
  "GET /store/products/:id": responses.product,
  "POST /store/carts": responses.cart,
  "GET /store/carts/:id": responses.cart,
  "POST /store/carts/:id": responses.cart,
  "POST /store/carts/:id/line-items": responses.cart,
  "POST /store/carts/:id/line-items/:line_id": responses.cart,
  "DELETE /store/carts/:id/line-items/:line_id": responses.removedLineItem,
}

function validatorFor(expected: ExpectedResponse) {
  const { json, errorType, messageCode } = expected
  const cacheKey = JSON.stringify([json, errorType, messageCode])
  const existing = shared.get(cacheKey)
  if (existing) return existing

  const schema: SchemaObject = typeof json === "object" ? {
    type: "object",
    required: Object.keys(json),
    properties: Object.fromEntries(Object.entries(json).map(([field, type]) => [field, { type }])),
  } : { type: json }

  if (errorType || messageCode) {
    if (schema.type !== "object") throw new Error("Error codes require a JSON object contract")
    const properties = schema.properties as Record<string, SchemaObject> | undefined ?? {}
    const required = new Set<string>(schema.required ?? [])
    if (errorType) {
      properties.type = { type: "string", const: errorType }
      required.add("type")
    }
    if (messageCode) {
      properties.messages = {
        type: "array",
        contains: { type: "object", required: ["code"], properties: { code: { type: "string", const: messageCode } } },
      }
      required.add("messages")
    }
    schema.properties = properties
    schema.required = [...required]
  }

  const validate = ajv.compile(schema)
  shared.set(cacheKey, validate)
  return validate
}

export async function assertResponse(response: APIResponse, endpoint: Endpoint, expected: ExpectedResponse) {
  const [, method, path] = endpoint
  expect(response.status(), `${method} ${path} status`).toBe(expected.status)
  const media = (response.headers()["content-type"] ?? "").split(";")[0]
  expect(media, `${method} ${path} media type`).toBe(expected.media)

  let body: unknown
  if (expected.json) {
    const validate = expected.status < 300 ? detailed[`${method} ${path}`] : undefined
    body = await readJson(response, validate ?? validatorFor(expected), expected.status)
  }
  if (expected.text !== undefined) expect(await response.text()).toContain(expected.text)
  if (expected.location) {
    const location = new URL(response.headers().location, response.url())
    const source = new URL(response.url())
    const loopback = ["127.0.0.1", "localhost", "[::1]"]
    // Next.js can return the loopback alias while retaining the sandbox port.
    expect(location.protocol).toBe(source.protocol)
    expect(location.port).toBe(source.port)
    expect(loopback.includes(source.hostname) ? loopback : [source.hostname]).toContain(location.hostname)
    expect(location.pathname).toBe(expected.location)
  }
  return body
}
