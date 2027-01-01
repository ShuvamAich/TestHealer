import { test } from "@playwright/test"
import { verifyEndpoint } from "../../../support/endpoint-test"
import { readCases } from "../../../test-data-factory/endpoint-case"
import { prepareEndpoint, type PreparedEndpoint } from "../../../test-data-factory/prepare"
import data from "../../../test-data-factory/admin/shipping-option-types/requests.json"

for (const scenario of readCases(data["shipping-option-types.delete"])) {
  test.describe(`${scenario.path.slice(1)} DELETE requests`, () => {
    let prepared: PreparedEndpoint

    test.beforeEach(async ({ request }) => {
      prepared = await prepareEndpoint(request, "medusa", "DELETE", scenario)
    })

    test(scenario.title, async ({ request }, testInfo) => {
      await verifyEndpoint(request, prepared, testInfo)
    })
  })
}
