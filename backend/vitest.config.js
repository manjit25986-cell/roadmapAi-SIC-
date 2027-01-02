import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: "./tests/global-setup.js",
    setupFiles: "./tests/setup.js",
    fileParallelism: false,
    reporters: ["default", "json"],
    outputFile: { json: "../reports/raw/backend.json" },
    coverage: {
      provider: "v8",
      include: ["src/**/*.js"],
      exclude: ["src/generated/**"],
      reporter: ["text-summary", "html", "json-summary"],
      reportsDirectory: "../reports/coverage/backend",
    },
  },
});
