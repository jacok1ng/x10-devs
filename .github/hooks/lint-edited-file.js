#!/usr/bin/env node
// postToolUse / PostToolUse: lint only the file(s) this edit touched.
// No jq/bash-JSON on this box, so parsing happens here in Node (same script
// serves the Copilot CLI and VS Code "Local" payload shapes).
"use strict"

const { execFileSync } = require("node:child_process")
const fs = require("node:fs")

const LINTABLE = /\.(ts|tsx|js|jsx|mjs|cjs)$/
const READ_ONLY_TOOL = /read|view|search|grep|list|glob|fetch|get_/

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

// Multi-file edits nest paths (e.g. replacements[].filePath): walk recursively.
function collectPaths(value, out) {
  if (!value || typeof value !== "object") return
  if (Array.isArray(value)) {
    for (const item of value) collectPaths(item, out)
    return
  }
  for (const [key, val] of Object.entries(value)) {
    if (
      (key === "file_path" || key === "filePath" || key === "path") &&
      typeof val === "string"
    ) {
      out.add(val)
    }
    collectPaths(val, out)
  }
}

function emit(message) {
  process.stdout.write(
    JSON.stringify({
      additionalContext: message,
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: message,
      },
    }),
  )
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

  const toolName = String(input.tool_name ?? input.toolName ?? "").toLowerCase()
  if (READ_ONLY_TOOL.test(toolName)) process.exit(0)

  let toolArgs = input.tool_input ?? input.toolArgs ?? {}
  if (typeof toolArgs === "string") toolArgs = safeParse(toolArgs) ?? {}

  const paths = new Set()
  collectPaths(toolArgs, paths)

  const files = [...paths].filter((p) => LINTABLE.test(p) && fs.existsSync(p))
  if (files.length === 0) process.exit(0)

  const npxBin = process.platform === "win32" ? "npx.cmd" : "npx"
  const failures = []

  for (const file of files) {
    try {
      // .cmd files need shell:true on Windows (Node no longer auto-wraps them, CVE-2024-27980).
      execFileSync(npxBin, ["eslint", "--fix", "--quiet", file], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        shell: process.platform === "win32",
      })
    } catch (err) {
      const output =
        `${err.stdout || ""}${err.stderr || ""}` ||
        "(eslint failed with no output)"
      failures.push(`ESLint reported errors in ${file}:\n${output}`)
    }
  }

  if (failures.length > 0) emit(failures.join("\n\n"))
  process.exit(0)
}

main()
