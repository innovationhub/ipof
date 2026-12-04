import { defineConfig, devices } from "@playwright/test"

const siteUrl = process.env.IPOF_DEPLOYED_URL
if (!siteUrl || !/^https:\/\/(?:ipof\.co\.uk|www\.ipof\.co\.uk|d[a-z0-9]+\.cloudfront\.net)\/?$/.test(siteUrl)) {
  throw new Error("Set IPOF_DEPLOYED_URL to the HTTPS IPOF domain or CloudFront URL from SST")
}

export default defineConfig({
  testDir: "./tests/deployed",
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: siteUrl,
    trace: "retain-on-failure",
  },
})
