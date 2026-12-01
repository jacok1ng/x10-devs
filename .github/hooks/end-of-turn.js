#!/usr/bin/env node
// agentStop / Stop: sweep everything this turn changed, send the agent back once.
"use strict"

const { execFileSync } = require("node:child_process")
const fs = require("node:fs")

const LINTABLE = /\.(ts|tsx|js|jsx|mjs|cjs)$/

function readStdin() {
  try {
    return fs.readFileSync(0, "utf8")
  } catch {
    return ""
  }
}

function safeParse(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

// A Vitest/Test-Explorer process may already be running in this session and
// leaks its runner/pool env into every child process. A fresh `vitest run`
// that inherits those vars fails with "Vitest failed to find the runner" —
// strip them and force non-interactive mode.
function childEnv() {
  const env = { ...process.env, CI: "1" }
  for (const key of Object.keys(env)) {
    if (/VITEST|TINYPOOL|^VITE_/i.test(key)) delete env[key]
  }
  return env
}

function run(cmd, args) {
  try {
    // .cmd files need shell:true on Windows (Node no longer auto-wraps them, CVE-2024-27980).
    const useShell = process.platform === "win32" && cmd.endsWith(".cmd")
    const out = execFileSync(cmd, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      shell: useShell,
      env: childEnv(),
    })
    return { ok: true, out }
  } catch (err) {
    return {
      ok: false,
      out:
        `${err.stdout || ""}${err.stderr || ""}` ||
        "(command failed with no output)",
    }
  }
}

function main() {
  const input = safeParse(readStdin()) ?? {}

  if (input.cwd && fs.existsSync(input.cwd)) {
    try {
      process.chdir(input.cwd)
    } catch {
      // stay in the current cwd if the payload's cwd is stale
    }
  }

  // Vitest can load duplicate runner modules when Windows drive-letter casing differs.
  process.chdir(fs.realpathSync.native(process.cwd()))

  // Already sent the agent back once this turn — let it finish rather than loop.
  if (input.stop_hook_active === true) process.exit(0)

  const gitBin = "git"
  const diff = run(gitBin, ["diff", "--name-only", "HEAD"])
  const untracked = run(gitBin, ["ls-files", "-o", "--exclude-standard"])
  const changed = new Set(
    `${diff.out}\n${untracked.out}`
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  )

  if (changed.size === 0) process.exit(0)

  const npxBin = process.platform === "win32" ? "npx.cmd" : "npx"
  const files = [...changed].filter((f) => LINTABLE.test(f) && fs.existsSync(f))

  let report = ""

  // Covers edits made through a shell command, which never reach the per-edit hook.
  if (files.length > 0) {
    const lint = run(npxBin, ["eslint", "--quiet", ...files])
    if (!lint.ok) report += `ESLint errors in changed files:\n${lint.out}\n\n`
  }

  // Run the configured suite on every changed worktree.
  const tests = run(npxBin, ["vitest", "run"])
  if (!tests.ok) report += `Tests fail:\n${tests.out}\n\n`

  const typecheck = run(npxBin, ["tsc", "--noEmit", "--pretty", "false"])
  if (!typecheck.ok) report += `Typecheck fails:\n${typecheck.out}\n\n`

  if (report) {
    const message = `Fix these before you finish:\n\n${report}`
    process.stdout.write(
      JSON.stringify({
        decision: "block",
        reason: message,
        hookSpecificOutput: {
          hookEventName: "Stop",
          decision: "block",
          reason: message,
        },
      }),
    )
  }
  process.exit(0)
}

main()
