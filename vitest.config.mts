import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: [
        "src/config/**/*.ts",
        "src/app/api/**/*.ts",
        "src/core/**/*.ts",
        "src/providers/**/*.ts",
        "src/services/**/*.ts",
      ],
      exclude: ["src/core/ports.ts", "src/core/rules/types.ts"],
      thresholds: {
        "src/core/**/*.ts": {
          lines: 90,
          functions: 90,
          branches: 85,
          statements: 90,
        },
        "src/providers/**/*.ts": {
          lines: 90,
          branches: 80,
        },
        "src/services/**/*.ts": {
          lines: 90,
          branches: 80,
        },
      },
    },
  },
});
