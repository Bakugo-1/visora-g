import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  fullyParallel: false,
  reporter: "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "tablet", use: { ...devices["iPad Mini"] } },
    { name: "mobile", use: { ...devices["iPhone 13"] } },
  ],
  webServer: [
    { command: "pnpm dev:web", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120_000 },
    { command: "pnpm dev:admin", url: "http://localhost:3002/sign-in", reuseExistingServer: true, timeout: 120_000 },
  ],
});
