import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    pool: "forks",
    include: [
      "src/lib/training-plan-generator.test.ts",
      "scripts/__tests__/agent-hooks.test.ts",
    ],
  },
})
