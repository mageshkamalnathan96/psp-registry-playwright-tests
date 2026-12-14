import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const PORT = Number(process.env.PORT || 3100);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// BDD: Gherkin feature files are compiled into Playwright specs by `bddgen`.
const bddTestDir = defineBddConfig({
  features: "tests/features/*.feature",
  steps: ["tests/features/steps/*.ts", "tests/support/fixtures.ts"],
  outputDir: ".features-gen",
});

// Use a locally installed Chrome when CHROME_PATH is set (e.g. locked-down machines).
const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};

export default defineConfig({
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["junit", { outputFile: "test-results/junit.xml" }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Video needs Playwright's ffmpeg; skip it when running against a locally installed Chrome.
    video: process.env.CHROME_PATH ? "off" : "retain-on-failure",
    launchOptions,
  },
  globalSetup: "./tests/support/global-setup.ts",
  projects: [
    { name: "api", testDir: "tests/api" },
    { name: "perf", testDir: "tests/perf" },
    { name: "ui-chromium", testDir: "tests/ui", use: { ...devices["Desktop Chrome"], launchOptions } },
    { name: "ui-mobile", testDir: "tests/ui", grep: /@smoke/, use: { ...devices["Pixel 7"], launchOptions } },
    { name: "a11y", testDir: "tests/a11y", use: { ...devices["Desktop Chrome"], launchOptions } },
    { name: "bdd", testDir: bddTestDir, use: { ...devices["Desktop Chrome"], launchOptions } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `node app/server.js`,
        url: `${BASE_URL}/api/health`,
        env: { TEST_MODE: "1", PORT: String(PORT) },
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
