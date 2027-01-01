import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import type { JSONReport, JSONReportSuite, JSONReportTest, Reporter } from "@playwright/test/reporter"

type Status = JSONReportTest["status"]
type Counts = Record<Status, number>
type TestRow = { id: string; title: string; group: string; project: string; status: Status }
type Folder = { folders: Map<string, Folder>; files: Map<string, TestRow[]>; counts: Counts }

const labels = { expected: "Passed", unexpected: "Failed", flaky: "Flaky", skipped: "Skipped" } satisfies Record<Status, string>

function counts(): Counts {
  return { expected: 0, unexpected: 0, flaky: 0, skipped: 0 }
}

function folder(): Folder {
  return { folders: new Map(), files: new Map(), counts: counts() }
}

function addTest(root: Folder, path: string, test: TestRow) {
  const parts = path.split(/[\\/]/).filter(Boolean)
  const filename = parts.pop() ?? "Unassigned tests"
  let node = root
  node.counts[test.status]++
  for (const part of parts) {
    let child = node.folders.get(part)
    if (!child) {
      child = folder()
      node.folders.set(part, child)
    }
    child.counts[test.status]++
    node = child
  }
  const rows = node.files.get(filename) ?? []
  rows.push(test)
  node.files.set(filename, rows)
}

function addSuite(root: Folder, suite: JSONReportSuite, groups: string[]) {
  for (const spec of suite.specs) {
    for (const test of spec.tests) {
      addTest(root, spec.file, {
        id: spec.id,
        title: spec.title,
        group: groups.join(" › "),
        project: test.projectName,
        status: test.status,
      })
    }
  }

  for (const child of suite.suites ?? []) {
    addSuite(root, child, child.title ? [...groups, child.title] : groups)
  }
}

function escapeHtml(value: string) {
  const chars: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }
  return value.replace(/[&<>"']/g, (char) => chars[char])
}

function statusSummary(values: Counts) {
  const parts = (Object.keys(labels) as Status[])
    .filter((status) => values[status] > 0)
    .map((status) => `<span class="${status}">${values[status]} ${labels[status].toLowerCase()}</span>`)
  return `<span class="counts">${parts.join(" · ")}</span>`
}

function renderFile(filename: string, rows: TestRow[], showProject: boolean) {
  const totals = counts()
  const tests = rows.map((row) => {
    totals[row.status]++
    const detail = [row.group, showProject ? row.project : ""].filter(Boolean).join(" · ")
    const href = `index.html#?testId=${encodeURIComponent(row.id)}`
    return `<li><a href="${href}">${escapeHtml(row.title)}</a> <span class="${row.status}">${labels[row.status]}</span>${detail ? `<small>${escapeHtml(detail)}</small>` : ""}</li>`
  })
  return `<details${totals.unexpected ? " open" : ""}><summary>${escapeHtml(filename)} ${statusSummary(totals)}</summary><ul>${tests.join("")}</ul></details>`
}

function renderFolder(node: Folder, showProject: boolean): string {
  const directories = [...node.folders].sort(([left], [right]) => left.localeCompare(right)).map(([name, child]) =>
    `<details${child.counts.unexpected ? " open" : ""}><summary>${escapeHtml(name)}/ ${statusSummary(child.counts)}</summary><div class="branch">${renderFolder(child, showProject)}</div></details>`,
  )
  const files = [...node.files].sort(([left], [right]) => left.localeCompare(right)).map(([name, rows]) => renderFile(name, rows, showProject))
  return [...directories, ...files].join("\n")
}

export async function writeFolderReport(jsonFile: string, reportDirectory: string) {
  const report: JSONReport = JSON.parse(await readFile(jsonFile, "utf8"))
  const root = folder()
  for (const suite of report.suites) addSuite(root, suite, [])
  const total = Object.values(root.counts).reduce((sum, value) => sum + value, 0)
  const tree = renderFolder(root, report.config.projects.length > 1)
  const infrastructure = report.errors.length ? `<p class="unexpected">${report.errors.length} run ${report.errors.length === 1 ? "error" : "errors"}. See the full Playwright report.</p>` : ""
  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Playwright results by folder</title>
<style>
  :root { color-scheme: light dark; font: 16px/1.5 system-ui, sans-serif }
  body { margin: 0; background: light-dark(#f5f7fb, #141a24); color: light-dark(#172237, #e1e9fa) }
  main { max-width: 76rem; margin: auto; padding: 1.5rem }
  h1 { margin: 0 0 .4rem; font-size: 1.65rem }
  header { margin-bottom: 1.2rem }
  header p { margin: .35rem 0 }
  a { color: light-dark(#1d50a0, #9fbfff) }
  details { margin: .3rem 0; border: 1px solid light-dark(#dce3ee, #334259); border-radius: .4rem; background: light-dark(white, #1d2737) }
  summary { cursor: pointer; padding: .48rem .7rem; overflow-wrap: anywhere }
  .branch { margin: 0 .55rem .55rem .85rem }
  .counts { margin-left: .55rem; font-size: .86rem; font-weight: normal }
  ul { margin: 0; padding: .25rem .8rem .55rem 2rem }
  li { padding: .23rem 0; overflow-wrap: anywhere }
  li span { margin-left: .4rem; font-size: .85rem }
  small { display: block; color: light-dark(#4e607a, #b6c4df) }
  .expected { color: light-dark(#246448, #91d4ae) }
  .unexpected { color: light-dark(#a52537, #ffabb7) }
  .flaky { color: light-dark(#8a5412, #ffcf83) }
  .skipped { color: light-dark(#50617a, #b6c4df) }
</style>
<main>
  <header>
    <h1>Playwright results by folder</h1>
    <p>${total} ${total === 1 ? "test" : "tests"} ${statusSummary(root.counts)}</p>
    <p><a href="index.html">Full Playwright report</a></p>
    ${infrastructure}
  </header>
  ${tree || "<p>No tests were recorded for this run.</p>"}
</main>
</html>`

  await mkdir(reportDirectory, { recursive: true })
  await writeFile(join(reportDirectory, "folders.html"), html)
}

export default class FolderReporter implements Reporter {
  constructor(private options: { jsonFile: string; reportDirectory: string }) {}

  async onExit() {
    // Both built-in reports have finished writing before this hook.
    await writeFolderReport(this.options.jsonFile, this.options.reportDirectory)
  }

  printsToStdio() { return false }
}
