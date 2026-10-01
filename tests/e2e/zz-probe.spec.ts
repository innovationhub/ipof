import { test, type Page } from "@playwright/test"
async function tabs(page: Page, label: string, n = 4) {
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Tab")
    out.push(await page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      const where = el.closest("#primary-navigation") ? "OUTER" : el.closest("main") ? "MAIN" : "OTHER"
      return `${where}:${el.tagName}:${(el.innerText || el.getAttribute("aria-label") || "").slice(0, 40).replace(/\n/g, " ")}`
    }))
  }
  console.log(label, "\n  " + out.join("\n  "))
}
test("probe", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/modules/topic-1-overview/2")
  await page.waitForTimeout(500)
  await page.goto("/")
  await page.waitForTimeout(800)
  await tabs(page, browserName + " HOME FRESH")
  await page.goto("/")
  await page.waitForTimeout(800)
  await page.mouse.click(900, 400)
  await tabs(page, browserName + " HOME AFTER CLICKING PAGE", 2)
  await page.goto("/modules/topic-1-overview/2")
  await page.waitForTimeout(500)
  await page.locator("#primary-navigation a", { hasText: "Home" }).click()
  await page.waitForTimeout(800)
  await tabs(page, browserName + " HOME VIA SIDEBAR LINK", 2)
})
