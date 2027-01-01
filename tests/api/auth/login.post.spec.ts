import { test } from "@playwright/test"
import { verifyEndpoint } from "../../support/endpoint-test"
import login from "../../test-data-factory/auth/login.json"
import { readCases } from "../../test-data-factory/endpoint-case"
import { prepareEndpoint, type PreparedEndpoint } from "../../test-data-factory/prepare"

const responses = new Map<string, unknown>([
  ["authorized", login.authorized],
  ["unauthorized", login.unauthorized],
])
const [tokenCase] = readCases([{ ...login.tokenCheck, auth: "anonymous" }])

test.describe("auth/login POST requests", () => {
  for (const scenario of login.cases) {
    const [credentialsCase] = readCases([{
      path: login.path,
      pathParameters: login.pathParameters,
      title: scenario.title,
      auth: "anonymous",
      body: scenario.body,
      expected: responses.get(scenario.response),
    }])
    test.describe(() => {
      let prepared: PreparedEndpoint
      let tokenCheck: PreparedEndpoint | undefined

      test.beforeEach(async ({ request }) => {
        prepared = await prepareEndpoint(request, "medusa", "POST", credentialsCase)
        tokenCheck = scenario.verifyToken
          ? await prepareEndpoint(request, "medusa", "GET", tokenCase)
          : undefined
      })

      test(scenario.title, async ({ request }, testInfo) => {
        const body = await verifyEndpoint(request, prepared, testInfo)
        if (tokenCheck) {
          // The successful login response contract requires a string token.
          const { token } = body as { token: string }
          await verifyEndpoint(request, {
            ...tokenCheck,
            headers: { authorization: `Bearer ${token}` },
          }, testInfo)
        }
      })
    })
  }
})
