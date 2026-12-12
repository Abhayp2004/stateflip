import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./scripts",
  testMatch: ["screenshots.spec.ts", "preview.spec.ts"],
  fullyParallel: false,
  retries: 0,
  timeout: 120000,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:43127",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    colorScheme: "dark",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
