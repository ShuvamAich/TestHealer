export const runtimeVariables = {
  medusa: "TESTHEALER_API_BASE_URL",
  storefront: "TESTHEALER_STOREFRONT_BASE_URL",
  publishableKey: "TESTHEALER_API_PUBLISHABLE_KEY",
  adminToken: "TESTHEALER_ADMIN_TOKEN",
  adminEmail: "TESTHEALER_ADMIN_EMAIL",
  adminPassword: "TESTHEALER_ADMIN_PASSWORD",
  seed: "TESTHEALER_ENDPOINT_SEED",
} as const

export function readRuntimeData() {
  function required(name: string) {
    const value = process.env[name]
    if (!value) throw new Error(`Missing ${name}. Start the isolated Playwright test environment first.`)
    return value
  }

  return {
    baseURLs: { medusa: required(runtimeVariables.medusa), storefront: required(runtimeVariables.storefront) },
    publishableKey: required(runtimeVariables.publishableKey),
    adminToken: required(runtimeVariables.adminToken),
    adminEmail: required(runtimeVariables.adminEmail),
    adminPassword: required(runtimeVariables.adminPassword),
    seed: JSON.parse(required(runtimeVariables.seed)) as Record<string, string>,
  }
}
