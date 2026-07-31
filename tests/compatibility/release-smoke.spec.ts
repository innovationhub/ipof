import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
            document.documentElement.clientWidth &&
          document.body.scrollWidth <= document.documentElement.clientWidth
      )
    )
    .toBe(true)
}

async function expectAccessiblePage(page: Page, path: string, heading: string) {
  await page.goto(path)
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible()
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
  await expectNoHorizontalOverflow(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
}

test.describe("release compatibility smoke", () => {
  test("renders representative routes without accessibility or reflow regressions", async ({
    page,
  }) => {
    await expectAccessiblePage(page, "/", "Mental Health Forum Moderator Training")
    await expectAccessiblePage(
      page,
      "/modules/topic-1-overview?step=1",
      "Topic 1: Overview"
    )
    await expectAccessiblePage(page, "/glossary", "Glossary")
    await expectAccessiblePage(page, "/resources", "Resources")
    await expectAccessiblePage(page, "/quiz", "Final quiz")
    await expectAccessiblePage(page, "/accessibility", "Accessibility statement")
  })

  test("loads local media, captions and transcript controls", async ({ page }) => {
    await page.goto("/modules/topic-1-overview?step=3")

    const video = page.locator("video")
    await expect(video).toBeVisible()
    await expect(video.locator("source")).toHaveAttribute(
      "src",
      "/media/videos/overview.mp4"
    )
    await expect(video.locator("track[kind=captions]")).toHaveAttribute(
      "src",
      "/media/captions/overview.en.vtt"
    )
    await page.getByRole("button", { name: "Transcript" }).click()
    await expect(page.getByText("Welcome to our moderator training overview.")).toBeVisible()
  })

  test("persists an exact learning position across navigation", async ({ page }) => {
    await page.goto("/modules/topic-1-overview?step=1")
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(page).toHaveURL(/step=2/)
    await page.goto("/")
    await expect(
      page.getByRole("link", { name: "Resume Overview", exact: true })
    ).toHaveAttribute("href", /topic-1-overview\/?\?step=2/)
  })

  test("opens and closes the responsive navigation when present", async ({ page }) => {
    await page.goto("/")
    const trigger = page.getByRole("button", { name: "Open navigation" })
    test.skip(!(await trigger.isVisible()), "persistent navigation is used at this viewport")

    await trigger.click()
    const dialog = page.getByRole("dialog", { name: "Navigation" })
    await expect(dialog).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })
})
