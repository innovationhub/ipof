import { defineConfig, devices } from "@playwright/test"

const port = 3200
const baseURL = `http://127.0.0.1:${port}`
const basePath = "/mental-health-forum-moderator-toolkit"

export default defineConfig({
  testDir: "./tests/hosting",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report/hosting" }]]
    : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: `node scripts/serve-static-export.mjs --hostname 127.0.0.1 --port ${port} --base-path ${basePath} --host-fixture tests/fixtures/bhft-host.html`,
    url: `${baseURL}/bhft-host/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: "bhft-desktop",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "bhft-mobile",
      use: { ...devices["Pixel 7"] },
    },
  ],
})
