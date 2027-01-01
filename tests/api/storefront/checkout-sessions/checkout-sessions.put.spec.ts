import { test } from "@playwright/test"
import { verifyEndpoint } from "../../../support/endpoint-test"
import { readCases } from "../../../test-data-factory/endpoint-case"
import { prepareEndpoint, type PreparedEndpoint } from "../../../test-data-factory/prepare"
import data from "../../../test-data-factory/storefront/checkout-sessions/requests.json"

for (const scenario of readCases(data["checkout-sessions.put"])) {
  test.describe(`${scenario.path.slice(1)} PUT requests`, () => {
    let prepared: PreparedEndpoint

    test.beforeEach(async ({ request }) => {
      prepared = await prepareEndpoint(request, "storefront", "PUT", scenario)
    })

    test(scenario.title, async ({ request }, testInfo) => {
      await verifyEndpoint(request, prepared, testInfo)
    })
  })
}
