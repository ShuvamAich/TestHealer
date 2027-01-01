import { once } from "node:events"
import { get } from "node:http"
import { setTimeout as delay } from "node:timers/promises"
import { expect, type APIRequestContext, type TestInfo } from "@playwright/test"
import type { PreparedEndpoint } from "../test-data-factory/prepare"
import { assertResponse } from "./endpoint-responses"

export async function verifyEndpoint(request: APIRequestContext, prepared: PreparedEndpoint, testInfo: TestInfo) {
  if (prepared.stream) {
    await verifySubscription(request, prepared, prepared.stream)
    return
  }

  const [, method] = prepared.endpoint
  const response = await request.fetch(prepared.url, {
    method,
    headers: prepared.headers,
    data: prepared.data,
    params: prepared.query,
    form: prepared.form,
    failOnStatusCode: false,
    maxRedirects: 0,
    timeout: 45_000,
  })

  try {
    return await assertResponse(response, prepared.endpoint, prepared.expected)
  } catch (error) {
    await testInfo.attach("endpoint-response", {
      contentType: "application/json",
      body: JSON.stringify({
        operation: prepared.endpoint.join(" "),
        status: response.status(),
        media: response.headers()["content-type"],
      }),
    })
    throw error
  } finally {
    await response.dispose()
  }
}

async function verifySubscription(request: APIRequestContext, prepared: PreparedEndpoint, event: NonNullable<PreparedEndpoint["stream"]>) {
  const connection = get(prepared.url, { headers: prepared.headers, signal: AbortSignal.timeout(15_000) })
  const response = once(connection, "response")
  void response.catch(() => {})
  try {
    await once(connection, "finish")
    // Medusa may buffer the stream headers until the first event.
    const early = await Promise.race([response, delay(250, undefined)])
    if (!early) {
      const fixture = await request.post(new URL(`/admin/workflows-executions/${event.workflow}/run`, prepared.url).href, {
        headers: prepared.headers,
        data: { transaction_id: event.transaction, input: event.input },
        maxRedirects: 0,
        timeout: 10_000,
      })
      const status = fixture.status()
      await fixture.dispose()
      if (status !== 200) throw new Error(`Could not prepare an event for the subscription (HTTP ${status})`)
    }
    const [reply] = early ?? await response
    expect(reply.statusCode).toBe(prepared.expected.status)
    expect(reply.headers["content-type"]?.split(";")[0]).toBe(prepared.expected.media)
  } finally {
    connection.destroy()
  }
}
