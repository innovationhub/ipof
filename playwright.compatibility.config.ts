import { defineConfig, devices } from "@playwright/test"

const port = 3102
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: "./tests/compatibility",
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: `npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: "installed-chrome",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
      },
    },
    {
      name: "firefox-engine",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit-desktop-engine",
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "webkit-ipad-engine",
      use: { ...devices["iPad Pro 11"] },
    },
    {
      name: "android-chromium-engine",
      use: { ...devices["Pixel 7"] },
    },
  ],
})
