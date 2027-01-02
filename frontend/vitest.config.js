import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./tests/setup.js",
    reporters: ["default", "json"],
    outputFile: { json: "../reports/raw/frontend.json" },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{js,jsx}"],
      reporter: ["text-summary", "html", "json-summary"],
      reportsDirectory: "../reports/coverage/frontend",
    },
  },
});
