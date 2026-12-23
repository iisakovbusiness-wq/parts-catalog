import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  reporter: "list",
  expect: { timeout: 10_000 },
  use: { baseURL: process.env.BASE_URL, locale: "de-DE", trace: "retain-on-failure" },
  projects: [
    { name: "sign-in", testMatch: "sign-in.setup.ts" },
    {
      name: "with JavaScript",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
      dependencies: ["sign-in"],
    },
    {
      // The same tests again, in a browser that runs no scripts.
      name: "without JavaScript",
      testMatch: ["catalog.spec.ts", "editing.spec.ts", "sign-in.spec.ts"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        javaScriptEnabled: false,
      },
      dependencies: ["sign-in"],
    },
  ],
});
