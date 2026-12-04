import { expect, test } from "@playwright/test"

test("serves the toolkit over HTTPS and hydrates a protected deep link", async ({ page, request }) => {
  const home = await page.goto("/")
  expect(home?.status()).toBe(200)
  await expect(page.getByRole("heading", { name: "Mental Health Forum Moderator Toolkit" })).toBeVisible()

  const httpUrl = page.url().replace(/^https:/, "http:")
  const httpsRedirect = await request.get(httpUrl, { maxRedirects: 0 })
  expect(httpsRedirect.status()).toBe(301)
  expect(httpsRedirect.headers().location).toBe(page.url())

  const modulePath = "/modules/topic-1-overview/"
  const pageRedirect = await request.get(modulePath.slice(0, -1), { maxRedirects: 0 })
  expect(pageRedirect.status()).toBe(308)
  expect(pageRedirect.headers().location).toContain(modulePath)

  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      if (event.effectiveDirective.startsWith("script-src")) {
        document.documentElement.dataset.blockedScript = event.blockedURI
      }
    })
  })
  const modulePage = await page.goto(modulePath)
  expect(modulePage?.status()).toBe(200)
  const headers = await modulePage!.allHeaders()
  expect(headers.via).toContain("CloudFront")
  const policy = headers["content-security-policy"]
  expect(policy).toMatch(/script-src 'self'[^;]*'sha256-/)
  expect(policy.match(/script-src [^;]+/)?.[0]).not.toMatch(/'unsafe-(eval|inline)'/)
  expect(policy).toContain("frame-ancestors 'none'")
  await page.getByRole("button", { name: "Next", exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${modulePath}2/$`))
  await expect(page.locator("html")).not.toHaveAttribute("data-blocked-script")

  const missing = await page.goto(`${modulePath}missing-step/`)
  expect(missing?.status()).toBe(404)
  expect(await missing?.headerValue("content-security-policy")).toContain("frame-ancestors 'none'")
})

test("serves video ranges, captions and downloads from the site root", async ({ request }) => {
  const media = await request.get("/media/videos/overview.mp4", {
    headers: { Range: "bytes=0-1023" },
  })
  expect(media.status()).toBe(206)
  expect(media.headers()["content-range"]).toMatch(/^bytes 0-1023\/\d+$/)
  expect((await media.body()).length).toBe(1024)

  const captions = await request.get("/media/captions/overview.en.vtt")
  expect(captions.ok()).toBe(true)
  expect(await captions.text()).toMatch(/^WEBVTT/)

  const download = await request.get("/downloads/five-ways-to-wellbeing.pdf")
  expect(download.ok()).toBe(true)
  expect((await download.body()).subarray(0, 5).toString()).toBe("%PDF-")
})
