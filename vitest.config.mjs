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
      "src/lib/home-state.test.ts",
      "src/hooks/use-training-plan.test.ts",
      "src/hooks/use-profile.test.ts",
      "src/components/empty-state.test.tsx",
      "scripts/__tests__/agent-hooks.test.ts",
    ],
  },
})
