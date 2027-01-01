import { test } from "@playwright/test"
import { verifyEndpoint } from "../../../support/endpoint-test"
import { readCases } from "../../../test-data-factory/endpoint-case"
import { prepareEndpoint, type PreparedEndpoint } from "../../../test-data-factory/prepare"
import data from "../../../test-data-factory/storefront/products/requests.json"

for (const scenario of readCases(data["product-markdown-alias.get"])) {
  test.describe(`${scenario.path.slice(1)} GET requests`, () => {
    let prepared: PreparedEndpoint

    test.beforeEach(async ({ request }) => {
      prepared = await prepareEndpoint(request, "storefront", "GET", scenario)
    })

    test(scenario.title, async ({ request }, testInfo) => {
      await verifyEndpoint(request, prepared, testInfo)
    })
  })
}
