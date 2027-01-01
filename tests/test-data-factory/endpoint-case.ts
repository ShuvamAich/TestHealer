export type Service = "medusa" | "storefront"
export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS"
export type Endpoint = readonly [Service, Method, string]

export type JsonKind = "object" | "array" | "string" | "number" | "boolean" | "null"
export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }
export type JsonBody = Record<string, JsonValue>

export type ExpectedResponse = {
  status: number
  media: string
  json?: JsonKind | Record<string, JsonKind>
  errorType?: string
  messageCode?: string
  text?: string
  location?: string
}

export type EndpointCase = {
  path: string
  title: string
  expected: ExpectedResponse
  body?: JsonBody | null
  query?: Record<string, string>
  form?: Record<string, string>
  pathParameters?: Record<string, string>
  fixture?: "cart" | "cart-with-item" | "product-with-variant" | "publishable-api-key" | "admin-session"
  auth?: "anonymous"
}
import Ajv from "ajv"


const ajv = new Ajv({ allErrors: true })
const stringMap = { type: "object", additionalProperties: { type: "string" } }
const jsonKind = { enum: ["object", "array", "string", "number", "boolean", "null"] }

const validateCases = ajv.compile<EndpointCase[]>({
  type: "array",
  minItems: 1,
  items: {
    type: "object",
    required: ["path", "title", "expected"],
    additionalProperties: false,
    properties: {
      path: { type: "string", pattern: "^/" },
      title: { type: "string", minLength: 1 },
      expected: {
        type: "object",
        required: ["status", "media"],
        additionalProperties: false,
        properties: {
          status: { type: "integer", minimum: 100, maximum: 599 },
          media: { type: "string" },
          json: { anyOf: [jsonKind, { type: "object", additionalProperties: jsonKind }] },
          errorType: { type: "string" },
          messageCode: { type: "string" },
          text: { type: "string" },
          location: { type: "string" },
        },
      },
      body: { anyOf: [{ type: "object" }, { type: "null" }] },
      query: stringMap,
      form: stringMap,
      pathParameters: stringMap,
      fixture: { enum: ["cart", "cart-with-item", "product-with-variant", "publishable-api-key", "admin-session"] },
      auth: { const: "anonymous" },
    },
  },
})

export function readCases(data: unknown): EndpointCase[] {
  if (!validateCases(data)) {
    throw new Error(`Invalid endpoint test data: ${ajv.errorsText(validateCases.errors)}`)
  }
  return data
}
