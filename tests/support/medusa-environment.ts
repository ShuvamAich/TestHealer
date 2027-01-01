import { execFile, spawn, type ChildProcess } from "node:child_process"
import { randomUUID } from "node:crypto"
import { once } from "node:events"
import { existsSync } from "node:fs"
import { cp, mkdir, mkdtemp, rm, symlink } from "node:fs/promises"
import { createServer } from "node:net"
import { resolve } from "node:path"
import { loadEnvFile } from "node:process"
import { setTimeout as delay } from "node:timers/promises"
import { promisify } from "node:util"
import { Client } from "pg"
import { runtimeVariables } from "../test-data-factory/runtime"

const runFile = promisify(execFile)
const host = "127.0.0.1"
const backend = resolve(__dirname, "../../application/apps/backend")
const storefront = resolve(__dirname, "../../application/apps/storefront")
const cli = resolve(backend, "node_modules/@medusajs/cli/cli.js")

async function availablePort() {
  const listener = createServer()
  listener.listen(0, host)
  await once(listener, "listening")
  const address = listener.address()
  const closed = once(listener, "close")
  listener.close()
  await closed
  if (!address || typeof address === "string") throw new Error("Could not allocate a local API port")
  return address.port
}

async function stopServer(server: ChildProcess | undefined) {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null) return
  const closed = once(server, "close")
  if (process.platform === "win32") {
    await runFile("taskkill.exe", ["/PID", String(server.pid), "/T", "/F"], { windowsHide: true }).catch((error) => {
      if (server.exitCode === null && server.signalCode === null) throw error
    })
  } else {
    process.kill(-server.pid, "SIGTERM")
  }
  const stopped = await Promise.race([
    closed.then(() => true),
    delay(5_000, false, { ref: false }),
  ])
  if (!stopped) {
    if (process.platform === "win32") server.kill("SIGKILL")
    else process.kill(-server.pid, "SIGKILL")
    await closed
  }
}

function launch(args: string[], cwd: string, env: NodeJS.ProcessEnv) {
  const child = spawn(process.execPath, args, {
    cwd,
    env,
    detached: process.platform !== "win32",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  })
  let output = ""
  let error: Error | undefined
  const capture = (chunk: Buffer) => { output = (output + chunk.toString()).slice(-6000) }
  child.stdout?.on("data", capture)
  child.stderr?.on("data", capture)
  child.on("error", (failure) => { error = failure })
  return { child, details: () => error?.message ?? output }
}

async function waitForService(service: ReturnType<typeof launch>, url: string, headers?: Record<string, string>) {
  const deadline = Date.now() + 90_000
  while (Date.now() < deadline && service.child.pid && service.child.exitCode === null && service.child.signalCode === null) {
    try {
      const reply = await fetch(url, { headers, signal: AbortSignal.timeout(5_000) })
      if (reply.ok) return
    } catch {
      // The service is still starting.
    }
    await delay(250)
  }
  throw new Error(`Service did not become ready at ${url}\n${service.details()}`)
}

async function copyStorefront(directory: string) {
  const files = [
    "src", "public", "package.json", "next.config.js", "check-env-variables.js",
    "tsconfig.json", "next-env.d.ts", "postcss.config.js", "tailwind.config.js",
  ]
  await Promise.all(files.map((file) => cp(resolve(storefront, file), resolve(directory, file), { recursive: true })))
  await symlink(resolve(storefront, "node_modules"), resolve(directory, "node_modules"), process.platform === "win32" ? "junction" : "dir")
}

export default async function setup() {
  const envFile = resolve(__dirname, "../.env")
  if (existsSync(envFile)) loadEnvFile(envFile)
  const connectionString = process.env.TESTHEALER_TEST_DATABASE_URL
  if (!connectionString) throw new Error("Set TESTHEALER_TEST_DATABASE_URL in tests/.env or in the environment")
  if (!URL.canParse(connectionString)) throw new Error("TESTHEALER_TEST_DATABASE_URL is not a valid URL")
  const databaseUrl = new URL(connectionString)
  if (!/^postgres(ql)?:$/.test(databaseUrl.protocol) || !databaseUrl.hostname) {
    throw new Error("TESTHEALER_TEST_DATABASE_URL must be a PostgreSQL connection URL")
  }
  if (!existsSync(cli)) throw new Error("Install the Medusa dependencies in application/ before running the API tests")
  const nextCli = resolve(storefront, "node_modules/next/dist/bin/next")
  if (!existsSync(nextCli)) throw new Error("Install the storefront dependencies in application/ before running the API tests")

  const name = `testhealer_api_${randomUUID().replaceAll("-", "")}`
  const sandboxUrl = new URL(databaseUrl)
  sandboxUrl.pathname = `/${name}`
  const port = await availablePort()
  const baseURL = `http://${host}:${port}`
  const email = "endpoint-admin@testhealer.test"
  const password = randomUUID()
  const env = {
    ...process.env,
    NODE_ENV: "development",
    DATABASE_URL: sandboxUrl.href,
    DB_NAME: name,
    TESTHEALER_API_TEST: "1",
    TESTHEALER_API_FILES_DIRECTORY: "",
    MEDUSA_DISABLE_TELEMETRY: "1",
    STORE_CORS: baseURL,
    ADMIN_CORS: baseURL,
    AUTH_CORS: baseURL,
    JWT_SECRET: randomUUID(),
    COOKIE_SECRET: randomUUID(),
  }
  const secrets = [sandboxUrl.href, databaseUrl.href, databaseUrl.password, env.JWT_SECRET, env.COOKIE_SECRET, password]
  const redact = (value: string) => secrets.reduce((text, secret) => secret ? text.replaceAll(secret, "[redacted]") : text, value)

  const postgres = new Client({ connectionString, connectionTimeoutMillis: 5_000 })
  let created = false
  let server: ChildProcess | undefined
  let web: ChildProcess | undefined
  let runtimeDirectory: string | undefined
  async function cleanup() {
    try {
      if (web) await stopServer(web)
    } finally {
      try {
        await stopServer(server)
      } finally {
        try {
          // Only the database generated and created by this invocation is eligible for deletion.
          if (created) await postgres.query(`DROP DATABASE "${name}" WITH (FORCE)`)
        } finally {
          try {
            await postgres.end()
          } finally {
            // Only this run's storefront copy, build, and file exports are under this directory.
            if (runtimeDirectory) await rm(runtimeDirectory, { recursive: true, force: true, maxRetries: 3 })
          }
        }
      }
    }
  }

  try {
    // Keep Next.js and its dependencies on the same drive on Windows.
    const scratch = resolve(storefront, "../../.next")
    await mkdir(scratch, { recursive: true })
    runtimeDirectory = await mkdtemp(resolve(scratch, "testhealer-endpoints-"))
    env.TESTHEALER_API_FILES_DIRECTORY = resolve(runtimeDirectory, "files")
    await postgres.connect()
    await postgres.query(`CREATE DATABASE "${name}"`)
    created = true
    try {
      await runFile(process.execPath, [cli, "db:migrate"], { cwd: backend, env, timeout: 120_000 })
      await runFile(process.execPath, [cli, "user", "-e", email, "-p", password], { cwd: backend, env, timeout: 60_000 })
    } catch (error) {
      const { stdout, stderr } = error as { stdout?: string; stderr?: string }
      const details = redact(`${stdout ?? ""}\n${stderr ?? ""}`.trim()).slice(-4000)
      throw new Error(`Medusa provisioning failed for ${name}\n${details}`)
    }

    // The starter generates this publishable key during its initial seed.
    const seedDatabase = new Client({ connectionString: sandboxUrl.href, connectionTimeoutMillis: 5_000 })
    let key: string | undefined
    const seed: Record<string, string> = {}
    try {
      await seedDatabase.connect()
      const result = await seedDatabase.query<{ token: string }>(
        "SELECT token FROM api_key WHERE type = $1 AND title = $2 AND deleted_at IS NULL",
        ["publishable", "Default Publishable API Key"],
      )
      key = result.rows[0]?.token
      for (const [resource, query] of Object.entries({
        products: "SELECT id FROM product WHERE handle = 'sweatpants'",
        "product-variants": "SELECT id FROM product_variant WHERE sku = 'SWEATPANTS-S'",
        "product-categories": "SELECT id FROM product_category WHERE name = 'Pants'",
        "product-options": "SELECT id FROM product_option WHERE title = 'Size' ORDER BY id LIMIT 1",
        collections: "SELECT id FROM product_collection ORDER BY id LIMIT 1",
        regions: "SELECT id FROM region WHERE name = 'Europe'",
        "shipping-options": "SELECT id FROM shipping_option WHERE name = 'Standard Shipping'",
        "sales-channels": "SELECT id FROM sales_channel WHERE name = 'Default Sales Channel'",
        "stock-locations": "SELECT id FROM stock_location WHERE name = 'European Warehouse'",
        stores: "SELECT id FROM store WHERE name = 'Default Store'",
      })) {
        const row = (await seedDatabase.query<{ id: string }>(query)).rows[0]
        if (row) seed[resource] = row.id
      }
    } finally {
      await seedDatabase.end()
    }
    if (!key?.startsWith("pk_")) throw new Error("The Medusa seed did not create its expected publishable API key")

    const medusa = launch([cli, "start", "--host", host, "--port", String(port)], backend, env)
    server = medusa.child
    try {
      await waitForService(medusa, `${baseURL}/store/regions`, { "x-publishable-api-key": key })
    } catch (error) {
      throw new Error(redact((error as Error).message))
    }

    const login = await fetch(`${baseURL}/auth/user/emailpass`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!login.ok) throw new Error(`Could not authenticate the isolated admin (HTTP ${login.status})`)
    const { token } = await login.json()
    if (typeof token !== "string") throw new Error("The isolated admin sign-in did not return a token")

    try {
      const webDirectory = resolve(runtimeDirectory, "storefront")
      await mkdir(webDirectory)
      await copyStorefront(webDirectory)
      const webPort = await availablePort()
      const webURL = `http://${host}:${webPort}`
      const next = launch([nextCli, "dev", "--webpack", "--hostname", host, "--port", String(webPort)], webDirectory, {
        ...process.env,
        NEXT_TELEMETRY_DISABLED: "1",
        NEXT_PUBLIC_MEDUSA_BACKEND_URL: baseURL,
        NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: key,
        NEXT_PUBLIC_DEFAULT_REGION: "dk",
        NEXT_PUBLIC_BASE_URL: webURL,
      })
      web = next.child
      await waitForService(next, `${webURL}/.well-known/ucp`)
      process.env[runtimeVariables.storefront] = webURL
    } catch (error) {
      throw new Error(redact((error as Error).message))
    }

    process.env[runtimeVariables.medusa] = baseURL
    process.env[runtimeVariables.publishableKey] = key
    process.env[runtimeVariables.adminToken] = token
    process.env[runtimeVariables.adminEmail] = email
    process.env[runtimeVariables.adminPassword] = password
    process.env[runtimeVariables.seed] = JSON.stringify(seed)
    return cleanup
  } catch (error) {
    try {
      await cleanup()
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], `API setup and cleanup failed for ${name}`)
    }
    throw error
  }
}
