// Proof-of-life for the agent hooks in .github/hooks/. Runs the real scripts
// against a throwaway temp dir (never the developer's tree), stubbing only
// the linter/typecheck/test binaries behind a marker-driven fake `npx` on
// PATH (git, node and the scripts themselves stay real). See
// .github/skills/10x-configure-hook/SKILL.md Step 7.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

const REPO_ROOT = path.resolve(__dirname, "..", "..")
const LINT_SCRIPT = path.join(
  REPO_ROOT,
  ".github",
  "hooks",
  "lint-edited-file.js",
)
const STOP_SCRIPT = path.join(REPO_ROOT, ".github", "hooks", "end-of-turn.js")

const LINT_ERROR_MARKER = "LINT_ERROR_MARKER"
const LINT_SILENT_FAIL_MARKER = "LINT_SILENT_FAIL_MARKER"

let tmpDir: string
let fakeBinDir: string

function fakeNpxDispatcher() {
  return `#!/usr/bin/env node
"use strict"
const fs = require("node:fs")
const args = process.argv.slice(2)
const action = args[0]

if (action === "eslint") {
  const files = args.filter((a) => !a.startsWith("--"))
  const broken = files.filter((f) => {
    try { return fs.readFileSync(f, "utf8").includes("${LINT_ERROR_MARKER}") } catch { return false }
  })
  if (broken.length > 0) {
    process.stdout.write("fake eslint error in " + broken.join(", ") + "\\n")
    process.exit(1)
  }
  // Simulates a tool that fails without printing anything (no silent-success allowed).
  const silentlyBroken = files.some((f) => {
    try { return fs.readFileSync(f, "utf8").includes("${LINT_SILENT_FAIL_MARKER}") } catch { return false }
  })
  if (silentlyBroken) process.exit(1)
  process.exit(0)
}

if (action === "vitest") {
  if (
    fs.existsSync(".vitest-require-canonical-cwd") &&
    process.cwd() !== fs.realpathSync.native(process.cwd())
  ) {
    process.stdout.write("vitest cwd is not canonical\\n")
    process.exit(1)
  }
  if (fs.existsSync(".vitest-should-fail")) {
    process.stdout.write("fake vitest failure\\n")
    process.exit(1)
  }
  process.exit(0)
}

if (action === "tsc") {
  if (fs.existsSync(".tsc-should-fail")) {
    process.stdout.write("fake tsc failure\\n")
    process.exit(1)
  }
  process.exit(0)
}

process.exit(0)
`
}

function runHook(
  scriptPath: string,
  payload: unknown,
  opts: { cwd?: string } = {},
) {
  const input = typeof payload === "string" ? payload : JSON.stringify(payload)
  const result = execFileSync("node", [scriptPath], {
    input,
    cwd: opts.cwd ?? tmpDir,
    env: {
      ...process.env,
      PATH: `${fakeBinDir}${path.delimiter}${process.env.PATH}`,
    },
    encoding: "utf8",
  })
  return result.trim()
}

function writeFile(relPath: string, content: string) {
  const abs = path.join(tmpDir, relPath)
  fs.mkdirSync(path.dirname(abs), { recursive: true })
  fs.writeFileSync(abs, content)
  return abs
}

beforeAll(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-hooks-"))
  execFileSync("git", ["init", "-q"], { cwd: tmpDir })
  execFileSync("git", ["config", "user.email", "test@example.com"], {
    cwd: tmpDir,
  })
  execFileSync("git", ["config", "user.name", "Agent Hooks Test"], {
    cwd: tmpDir,
  })

  fakeBinDir = path.join(tmpDir, "fakebin")
  fs.mkdirSync(fakeBinDir, { recursive: true })
  const dispatcherSrc = path.join(fakeBinDir, "fake-npx.js")
  fs.writeFileSync(dispatcherSrc, fakeNpxDispatcher())

  // POSIX entry point (used when CI runs this on Linux).
  const posixPath = path.join(fakeBinDir, "npx")
  fs.writeFileSync(
    posixPath,
    `#!/usr/bin/env node\nrequire(${JSON.stringify(dispatcherSrc)})\n`,
  )
  fs.chmodSync(posixPath, 0o755)

  // Windows entry point (execFileSync resolves npx.cmd via PATHEXT, not npx).
  const winPath = path.join(fakeBinDir, "npx.cmd")
  fs.writeFileSync(winPath, `@node "${dispatcherSrc}" %*\n`)

  writeFile("README.md", "not code\n")

  // Baseline commit so `git diff --name-only HEAD` has something to compare against.
  writeFile(".gitkeep", "")
  execFileSync("git", ["add", "-A"], { cwd: tmpDir })
  execFileSync("git", ["commit", "-q", "-m", "baseline"], { cwd: tmpDir })
})

afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true })
})

describe("lint-edited-file.js (per-edit hook)", () => {
  it("blocks on a file with a lint error", () => {
    const file = writeFile("broken.ts", `const x = 1 // ${LINT_ERROR_MARKER}\n`)
    const out = runHook(LINT_SCRIPT, {
      cwd: tmpDir,
      tool_name: "edit",
      tool_input: { file_path: file },
    })

    expect(out).not.toBe("")
    const parsed = JSON.parse(out)
    expect(parsed.additionalContext).toContain("ESLint reported errors")
    expect(parsed.hookSpecificOutput.hookEventName).toBe("PostToolUse")
  })

  it("stays silent on a clean file", () => {
    const file = writeFile("clean.ts", "const x = 1\n")
    const out = runHook(LINT_SCRIPT, {
      cwd: tmpDir,
      tool_name: "edit",
      tool_input: { file_path: file },
    })

    expect(out).toBe("")
  })

  it("skips a file type the linter doesn't cover", () => {
    const file = path.join(tmpDir, "README.md")
    const out = runHook(LINT_SCRIPT, {
      cwd: tmpDir,
      tool_name: "edit",
      tool_input: { file_path: file },
    })

    expect(out).toBe("")
  })

  it("stays silent when the payload names a nonexistent file", () => {
    const out = runHook(LINT_SCRIPT, {
      cwd: tmpDir,
      tool_name: "edit",
      tool_input: { file_path: path.join(tmpDir, "does-not-exist.ts") },
    })

    expect(out).toBe("")
  })

  it("stays silent on an empty or unparseable payload", () => {
    expect(runHook(LINT_SCRIPT, {})).toBe("")
    expect(runHook(LINT_SCRIPT, "not json")).toBe("")
  })

  it("skips read-only tool calls even when they carry a broken path", () => {
    const file = writeFile(
      "broken-but-read.ts",
      `const x = 1 // ${LINT_ERROR_MARKER}\n`,
    )
    const out = runHook(LINT_SCRIPT, {
      cwd: tmpDir,
      tool_name: "read_file",
      tool_input: { file_path: file },
    })

    expect(out).toBe("")
  })

  it("finds the path inside a CLI-shaped toolArgs JSON string", () => {
    const file = writeFile(
      "broken-cli-shape.ts",
      `const x = 1 // ${LINT_ERROR_MARKER}\n`,
    )
    const out = runHook(LINT_SCRIPT, {
      cwd: tmpDir,
      toolName: "edit",
      toolArgs: JSON.stringify({ path: file }),
    })

    expect(out).not.toBe("")
    expect(JSON.parse(out).additionalContext).toContain(
      "ESLint reported errors",
    )
  })

  it("reports a failure instead of silently succeeding when the linter fails without output", () => {
    const file = writeFile(
      "unreachable-linter.ts",
      `const x = 1 // ${LINT_SILENT_FAIL_MARKER}\n`,
    )
    const out = runHook(LINT_SCRIPT, {
      cwd: tmpDir,
      tool_name: "edit",
      tool_input: { file_path: file },
    })

    expect(out).not.toBe("")
    const parsed = JSON.parse(out)
    expect(parsed.additionalContext).toContain("ESLint reported errors")
    expect(parsed.additionalContext).toContain("no output")
  })
})

describe("end-of-turn.js (Stop hook)", () => {
  it.skipIf(process.platform !== "win32")(
    "canonicalizes a lowercase drive letter before launching the test runner",
    () => {
      const marker = writeFile(".vitest-require-canonical-cwd", "")
      const canonicalCwd = fs.realpathSync.native(tmpDir)
      const lowercaseDriveCwd =
        canonicalCwd[0].toLowerCase() + canonicalCwd.slice(1)

      try {
        const out = runHook(STOP_SCRIPT, { cwd: lowercaseDriveCwd })
        // Earlier cases leave lint failures in this shared fixture.
        expect(out).not.toContain("Tests fail:")
      } finally {
        fs.rmSync(marker)
      }
    },
  )

  it("blocks when a changed file has a lint error, a failing test and a failing typecheck", () => {
    writeFile("stop-broken.ts", `const x = 1 // ${LINT_ERROR_MARKER}\n`)
    writeFile(".vitest-should-fail", "")
    writeFile(".tsc-should-fail", "")

    const out = runHook(STOP_SCRIPT, { cwd: tmpDir })

    expect(out).not.toBe("")
    const parsed = JSON.parse(out)
    expect(parsed.decision).toBe("block")
    expect(parsed.reason).toContain("ESLint errors in changed files")
    expect(parsed.reason).toContain("Tests fail")
    expect(parsed.reason).toContain("Typecheck fails")
    expect(parsed.hookSpecificOutput.hookEventName).toBe("Stop")

    fs.rmSync(path.join(tmpDir, "stop-broken.ts"))
    fs.rmSync(path.join(tmpDir, ".vitest-should-fail"))
    fs.rmSync(path.join(tmpDir, ".tsc-should-fail"))
  })

  it("stops retrying once stop_hook_active is true, even with broken state present", () => {
    writeFile("stop-broken-2.ts", `const x = 1 // ${LINT_ERROR_MARKER}\n`)

    const out = runHook(STOP_SCRIPT, { cwd: tmpDir, stop_hook_active: true })

    expect(out).toBe("")
    fs.rmSync(path.join(tmpDir, "stop-broken-2.ts"))
  })

  it("catches a lint error written directly to disk, bypassing the per-edit hook", () => {
    writeFile("bypassed.ts", `const x = 1 // ${LINT_ERROR_MARKER}\n`)

    const out = runHook(STOP_SCRIPT, { cwd: tmpDir })

    expect(out).not.toBe("")
    expect(JSON.parse(out).reason).toContain("bypassed.ts")
    fs.rmSync(path.join(tmpDir, "bypassed.ts"))
  })

  it("stays silent when nothing changed since the last commit", () => {
    const cleanDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "agent-hooks-clean-"),
    )
    execFileSync("git", ["init", "-q"], { cwd: cleanDir })
    execFileSync("git", ["config", "user.email", "test@example.com"], {
      cwd: cleanDir,
    })
    execFileSync("git", ["config", "user.name", "Agent Hooks Test"], {
      cwd: cleanDir,
    })
    fs.writeFileSync(path.join(cleanDir, ".gitkeep"), "")
    execFileSync("git", ["add", "-A"], { cwd: cleanDir })
    execFileSync("git", ["commit", "-q", "-m", "baseline"], { cwd: cleanDir })

    const out = runHook(STOP_SCRIPT, { cwd: cleanDir }, { cwd: cleanDir })
    expect(out).toBe("")

    fs.rmSync(cleanDir, { recursive: true, force: true })
  })
})
