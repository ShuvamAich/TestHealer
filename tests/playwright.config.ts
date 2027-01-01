import { randomUUID } from "node:crypto"
import { join } from "node:path"
import { defineConfig } from "@playwright/test"

const runId = (process.env.TESTHEALER_API_RUN_ID ??= randomUUID())
const results = join(__dirname, "test-results", runId)
const reportDirectory = join(__dirname, "playwright-report", runId)
const jsonFile = join(results, "results.json")

export default defineConfig({
  testDir: "./api",
  globalSetup: "./support/medusa-environment.ts",
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  outputDir: join(results, "artifacts"),
  reporter: [
    ["list"],
    ["html", { outputFolder: reportDirectory, open: "never" }],
    ["json", { outputFile: jsonFile }],
    ["./support/reporters/folder-report.ts", { jsonFile, reportDirectory }],
  ],
  projects: [{ name: "api-endpoints" }],
  use: { trace: "off" },
})
