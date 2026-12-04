import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"
import { readFile } from "node:fs/promises"

const progressKey = "ipof:moderator-toolkit:v1"
const legacyProgressKey = "moderator-toolkit:v1:progress"
const q10ResponseTextById: Record<string, string> = {
  PG1723109857354:
    "Move, edit, or delete the content if it presents a risk of harm to the wider community",
  PG1723109913406:
    "Provide information on correct use. If this ignored, considering restricting the account’s access to the forum.",
  PG1723110041485:
    "Closely follow the thread to ensure posts remain within forum rules. Take action to prevent escalation if necessary, such as reminding users of forum rules.",
}

async function clearProgress(page: Page) {
  await page.goto("/")
  await expect
    .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
    .not.toBeNull()
  await page.evaluate(
    ([currentKey, legacyKey]) => {
      window.localStorage.removeItem(currentKey)
      window.localStorage.removeItem(legacyKey)
    },
    [progressKey, legacyProgressKey]
  )
}

async function expectNoAccessibilityViolations(page: Page) {
  // Measure the settled UI, rather than a dialog fade or button transition.
  await page.evaluate(async () => {
    await Promise.all(document.getAnimations()
      .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
      .map(animation => animation.finished.catch(() => undefined)))
  })
  // Next.js adds its live region outside page landmarks after client navigation.
  const results = await new AxeBuilder({ page }).exclude("next-route-announcer").analyze()
  expect(results.violations).toEqual([])
}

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

async function expectWithinViewport(page: Page, locator: Locator) {
  const viewport = page.viewportSize()
  expect(viewport).not.toBeNull()
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()

  expect(box!.x).toBeGreaterThanOrEqual(-1)
  expect(box!.y).toBeGreaterThanOrEqual(-1)
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width + 1)
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height + 1)
}

async function followMainNavigation(page: Page, name: string) {
  const navigationButton = page.getByRole("button", { name: "Open navigation" })
  if (await navigationButton.isVisible()) await navigationButton.click()

  const links = await page.getByRole("link", { name, exact: true }).all()
  for (const link of links) {
    if (await link.isVisible()) {
      await link.click()
      return
    }
  }
  throw new Error(`Visible ${name} navigation link was not found`)
}

async function chooseQ10Match(matching: Locator, situationIndex: number, answerId: string) {
  await matching
    .locator(`[data-testid="match-situation-${situationIndex + 1}"]`)
    .getByRole("radio", { name: q10ResponseTextById[answerId] })
    .check()
}

test.describe("moderator toolkit", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("https://sentry.invalid/**", (route) => route.fulfill({ status: 200, body: "{}" }))
    await clearProgress(page)
  })

  test("loads the dashboard with modules and passes axe", async ({ page }) => {
    await page.goto("/")

    await expect
      .poll(() =>
        page.evaluate(() => {
          const styles = getComputedStyle(document.documentElement)
          return {
            primary: styles.getPropertyValue("--ipof-primary").trim(),
            primaryDeep: styles.getPropertyValue("--ipof-primary-deep").trim(),
            primaryForeground: styles
              .getPropertyValue("--ipof-primary-foreground")
              .trim(),
          }
        })
      )
      .toEqual({
        primary: "#005eb8",
        primaryDeep: "#004b93",
        primaryForeground: "#fff",
      })

    await expect(
      page.getByRole("heading", { name: "Mental Health Forum Moderator Toolkit" })
    ).toBeVisible()
    await expect(
      page.locator("main header").getByRole("img", { name: "Improving Peer Online Forums" })
    ).toHaveAttribute("src", "/course-assets/ipof-logo.jpg")
    await expect(
      page.getByRole("link", { name: "Topic 1: Overview", exact: true })
    ).toBeVisible()
    await expect(page.getByRole("link", { name: /glossary/i }).first()).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Start Topic 1", exact: true })
    ).toBeVisible()
    await expect(page.getByRole("link", { name: "Resume learning" })).toHaveCount(0)

    const topics = page.locator("#topics article")
    await expect(topics).toHaveCount(10)
    await expect(page.getByText("About 15 minutes each")).toBeVisible()
    await expect(topics.first().locator("img")).toHaveAttribute(
      "src",
      "/course-assets/topic1-edit.png"
    )
    await expect(
      page.getByRole("link", { name: "Topic 10: Course Summary", exact: true })
    ).toBeVisible()
    await expect(page.getByRole("link", { name: "Start Topic 10: Course Summary" })).toHaveAttribute(
      "href",
      /topic-10-course-summary/
    )
    await expect(page.getByRole("link", { name: "References" })).toHaveAttribute(
      "href",
      /topic-9-ongoing-learning\/9\/?/
    )
    await expect(page.getByRole("link", { name: "Resources" }).last()).toBeVisible()

    await expectNoAccessibilityViolations(page)
  })

  test("keeps analytics silent before consent and emits only governed events", async ({
    page,
  }) => {
    test.skip(
      !process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID,
      "analytics integration requires the test provider build configuration"
    )

    const providerRequests: string[] = []
    page.on("request", (request) => {
      if (
        request.url().startsWith("https://www.googletagmanager.com/") ||
        request.url().startsWith("https://analytics.invalid/")
      ) {
        providerRequests.push(request.url())
      }
    })
    await page.route("https://www.googletagmanager.com/**", (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: "window.__ipofGa4TestLoaded = true",
      })
    )
    await page.route("https://analytics.invalid/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
    )

    await page.goto("/")
    await page.waitForTimeout(100)
    expect(providerRequests).toEqual([])
    await expect
      .poll(() =>
        page.evaluate(() => window.ipofAnalytics?.getConsent() ?? "missing")
      )
      .toBe("denied")

    await page.evaluate(() => window.ipofAnalytics?.setConsent("granted"))
    await expect
      .poll(() =>
        page.evaluate(() =>
          (window.dataLayer ?? [])
            .map((entry) => Array.from(entry))
            .filter((entry) => entry[0] === "event")
            .map((entry) => entry[1])
        )
      )
      .toContain("toolkit_view")

    await page.getByRole("link", { name: "Start Topic 1", exact: true }).click()
    for (let step = 2; step <= 5; step += 1) {
      await page.getByRole("button", { name: "Next", exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`/topic-1-overview/${step}/?$`))
    }
    await page.getByRole("button", { name: "Next module" }).click()
    await followMainNavigation(page, "Resources")
    await page
      .getByRole("listitem")
      .filter({ hasText: "Five Ways to Wellbeing" })
      .getByRole("link", { name: "Download" })
      .click()
    await followMainNavigation(page, "Quiz")
    await followMainNavigation(page, "Home")
    await page.getByRole("button", { name: "Reset course progress" }).last().click()
    await page
      .getByRole("dialog", { name: "Reset course progress?" })
      .getByRole("button", { name: "Reset course progress" })
      .click()

    await expect
      .poll(() =>
        page.evaluate(() =>
          (window.dataLayer ?? [])
            .map((entry) => Array.from(entry))
            .filter((entry) => entry[0] === "event")
            .map((entry) => ({
              name: entry[1],
              properties: entry[2],
            }))
        )
      )
      .toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: "toolkit_view" }),
          expect.objectContaining({ name: "module_view" }),
          expect.objectContaining({ name: "module_complete" }),
          expect.objectContaining({ name: "resource_download" }),
          expect.objectContaining({ name: "quiz_start" }),
          expect.objectContaining({ name: "progress_reset" }),
        ])
      )

    const capturedEvents = await page.evaluate(() =>
      (window.dataLayer ?? [])
        .map((entry) => Array.from(entry))
        .filter((entry) => entry[0] === "event")
    )
    const capturedText = JSON.stringify(capturedEvents)
    expect(capturedText).not.toContain("Five Ways to Wellbeing")
    expect(capturedText).not.toContain("/downloads/")
    expect(capturedText).not.toContain("Keep this private reflection")
    expect(capturedText).not.toMatch(/PG\d{10,}/)
    expect(providerRequests.some((url) => url.includes("googletagmanager"))).toBe(true)

    const toolkitViews = capturedEvents.filter(
      (entry) => entry[1] === "toolkit_view"
    )
    expect(toolkitViews).toHaveLength(1)

    await page.evaluate(() => window.ipofAnalytics?.setConsent("denied"))
    const requestCountAfterRevocation = providerRequests.length
    await page.goto("/modules/topic-2-the-moderator-role")
    await page.waitForTimeout(100)
    expect(providerRequests).toHaveLength(requestCountAfterRevocation)
  })

  test("persists analytics choices and allows consent to be revoked", async ({ page }) => {
    test.skip(
      !process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID ||
      process.env.NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_OWNER !== "toolkit",
      "requires toolkit-owned analytics consent"
    )
    const providerRequests: string[] = []
    const expectTracingRate = async (rate: number) => {
      if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return
      await expect.poll(() => page.evaluate(() => {
        const carrier = (window as unknown as {
          __SENTRY__?: { version: string; [key: string]: unknown }
        }).__SENTRY__
        const sdk = carrier?.[carrier.version] as {
          defaultCurrentScope?: { getClient: () => { getOptions: () => { tracesSampler?: () => number } } }
        } | undefined
        return sdk?.defaultCurrentScope?.getClient()?.getOptions().tracesSampler?.()
      })).toBe(rate)
    }
    await page.route("https://www.googletagmanager.com/**", (route) => {
      providerRequests.push(route.request().url())
      return route.fulfill({ contentType: "application/javascript", body: "/* test provider */" })
    })
    await page.goto("/")
    const banner = page.getByRole("region", { name: "Analytics cookies" })
    await expect(banner).toBeVisible()
    expect(providerRequests).toEqual([])
    await expectTracingRate(0)
    await banner.getByRole("button", { name: "Reject analytics" }).click()
    await expect(banner).toHaveCount(0)
    await page.reload()
    await expect(page.getByRole("button", { name: "Open navigation" }).or(
      page.getByRole("button", { name: "Hide navigation" })
    ).first()).toBeVisible()
    expect(providerRequests).toEqual([])
    expect(await page.evaluate(() => localStorage.getItem("ipof:analytics-consent:v1"))).toBe("denied")
    await expectTracingRate(0)

    const openPreferences = async () => {
      const navigation = page.getByRole("button", { name: "Open navigation" })
      if (await navigation.isVisible()) await navigation.click()
      const buttons = await page.getByRole("button", { name: "Analytics preferences" }).all()
      for (const button of buttons) {
        if (await button.isVisible()) { await button.click(); return }
      }
      throw new Error("Analytics preferences unavailable")
    }
    await openPreferences()
    const dialog = page.getByRole("dialog", { name: "Analytics cookies" })
    await expect(dialog).toBeVisible()
    await dialog.getByRole("button", { name: "Allow analytics" }).click()
    await expect.poll(() => providerRequests.length).toBe(1)
    await expectTracingRate(0.1)
    await page.reload()
    await expect.poll(() => providerRequests.length).toBe(2)
    await expect(banner).toHaveCount(0)
    await expectTracingRate(0.1)
    await openPreferences()
    await dialog.getByRole("button", { name: "Reject analytics" }).click()
    await expect.poll(() => page.evaluate(() => window.ipofAnalytics?.getConsent())).toBe("denied")
    await expectTracingRate(0)
    expect(await page.evaluate((id) => window[`ga-disable-${id}`], process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID!)).toBe(true)
    const requestsAfterRevocation = providerRequests.length
    await page.reload()
    await expect.poll(() => page.evaluate(() => window.ipofAnalytics?.getConsent())).toBe("denied")
    expect(providerRequests).toHaveLength(requestsAfterRevocation)
    await expectTracingRate(0)
  })

  test("offers skip navigation and one clear page heading", async ({ page }) => {
    await page.goto("/")

    const skipLink = page.getByRole("link", { name: "Skip to main content" })
    await page.keyboard.press("Tab")
    await expect(skipLink).toBeFocused()
    await skipLink.press("Enter")
    await expect(page.locator("#main-content")).toBeFocused()
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)

    await page.goto("/accessibility")
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
    await expect(
      page.getByRole("heading", { name: "Compliance status" })
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Technical information about accessibility" })
    ).toBeVisible()
    await expect(page.getByText("We aim to respond to public queries within 5 working days."))
      .toBeVisible()
    await expect(
      page.getByRole("link", { name: "digital.marcomms@berkshire.nhs.uk" })
    ).toHaveAttribute("href", "mailto:digital.marcomms@berkshire.nhs.uk")
  })

  test("skips to topic content or topic steps from a topic page", async ({ page, isMobile }) => {
    test.skip(isMobile, "viewport widths are set explicitly below")

    for (const viewport of [
      { width: 1280, height: 1000 },
      { width: 768, height: 900 },
    ]) {
      await page.setViewportSize(viewport)
      await page.goto("/modules/topic-2-the-moderator-role/5")
      const heading = page.getByRole("heading", { level: 1 })
      await expect(heading).toBeVisible()

      await page.keyboard.press("Tab")
      const contentLink = page.getByRole("link", { name: "Skip to topic content" })
      await expect(contentLink).toBeFocused()
      await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveCount(0)
      await contentLink.press("Enter")
      await expect(heading).toBeFocused()

      await page.goto("/modules/topic-2-the-moderator-role/5")
      await expect(heading).toBeVisible()
      await page.keyboard.press("Tab")
      await page.keyboard.press("Tab")
      const stepsLink = page.getByRole("link", { name: "Skip to topic steps" })
      await expect(stepsLink).toBeFocused()
      await stepsLink.press("Enter")

      if (viewport.width >= 1280) {
        await expect(
          page.getByRole("navigation", { name: "Topic 2: The Moderator Role steps" })
        ).toBeFocused()
      } else {
        await expect(page.getByRole("button", { name: "Step completion" })).toBeFocused()
      }
    }
  })

  test("starts keyboard navigation at the skip links after clicking into a topic", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "desktop pointer navigation")

    await page.goto("/")
    await page.locator("main a[href*='/modules/']").first().click()
    await expect(page).toHaveURL(/\/modules\//)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

    await page.keyboard.press("Tab")
    await expect(page.getByRole("link", { name: "Skip to topic content" })).toBeFocused()
  })

  test("opens a module and persists local progress", async ({ page }) => {
    await page.goto("/modules/topic-1-overview")

    await expect(page.getByRole("heading", { name: "Topic 1: Overview" }).first()).toBeVisible()
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(page).toHaveURL(/\/2/)

    const stored = await page.evaluate((key) => window.localStorage.getItem(key), progressKey)
    expect(stored).toContain("topic-1-overview")

    await page.goto("/")
    await expect(page.getByText("In progress").first()).toBeVisible()
    await expect(page.getByRole("link", { name: "Resume Overview", exact: true })).toHaveAttribute(
      "href",
      /topic-1-overview\/2\/?/
    )
    await expect(
      page.getByRole("link", { name: "Resume Topic 1: Overview" })
    ).toHaveAttribute("href", /topic-1-overview\/2\/?/)
  })

  test("completes a step when a learner advances and retains it when going back", async ({ page }) => {
    const firstStepId = "PG1696930888397"

    await page.goto("/modules/topic-1-overview")
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(page).toHaveURL(/topic-1-overview\/2\/?$/)
    await expect
      .poll(() =>
        page.evaluate(
          ([key, stepId]) => {
            const stored = JSON.parse(window.localStorage.getItem(key) ?? "{}")
            return stored.completedStepIds?.["topic-1-overview"]?.includes(stepId) ?? false
          },
          [progressKey, firstStepId]
        )
      )
      .toBe(true)

    await page.getByRole("button", { name: "Previous", exact: true }).click()
    await expect(page).toHaveURL(/topic-1-overview\/?$/)
    await expect
      .poll(() =>
        page.evaluate(
          ([key, stepId]) => {
            const stored = JSON.parse(window.localStorage.getItem(key) ?? "{}")
            return stored.completedStepIds?.["topic-1-overview"]?.includes(stepId) ?? false
          },
          [progressKey, firstStepId]
        )
      )
      .toBe(true)
  })

  test("shows completed steps in compact module navigation", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await page.goto("/modules/topic-2-the-moderator-role")

    const compactStatus = page.getByRole("list", {
      name: "Topic 2: The Moderator Role step completion status",
    })
    await expect(compactStatus).toBeVisible()
    await expect(compactStatus.getByRole("button", { name: /Topic 2: The Moderator Role\..*Current step/ })).toBeVisible()
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(
      compactStatus.getByRole("button", {
        name: /Topic 2: The Moderator Role\..*Completed/,
      })
    ).toBeVisible()

    await compactStatus.getByRole("button", { name: /Key aspects/ }).click()
    await expect(page).toHaveURL(/topic-2-the-moderator-role\/3\/?$/)
    await expect(
      compactStatus.getByRole("button", {
        name: /Topic 2: The Moderator Role\..*Completed/,
      })
    ).toBeVisible()
    await expect(
      compactStatus.getByRole("button", {
        name: /Topic 2: The Moderator Role - Key aspects\..*Current step/,
      })
    ).toBeVisible()
  })

  test("uses the side step rail at laptop desktop widths", async ({ page }) => {
    const desktopViewports = [
      { width: 1280, height: 1000 },
      { width: 1366, height: 1000 },
      { width: 1440, height: 1000 },
      { width: 1536, height: 1000 },
    ]

    for (const viewport of desktopViewports) {
      await page.setViewportSize(viewport)
      await page.goto("/modules/topic-2-the-moderator-role/5")

      const sideRail = page.getByRole("complementary", {
        name: "Topic 2: The Moderator Role step navigation",
      })
      const compactOverview = page.getByRole("list", { name: /step completion status$/ })
      const heading = page.getByRole("heading", {
        level: 1,
        name: "Topic 2: The Moderator Role - Self-reflection",
      })

      await expect(sideRail).toBeVisible()
      await expect(compactOverview).toBeHidden()
      await expect(heading).toBeVisible()
      await expectNoHorizontalOverflow(page)

      const layout = await page.evaluate(() => {
        const rail = document.querySelector(
          'aside[aria-label="Topic 2: The Moderator Role step navigation"]'
        )
        const headingElement = document.querySelector("h1")
        if (!rail || !headingElement) return null
        const railBox = rail.getBoundingClientRect()
        const headingBox = headingElement.getBoundingClientRect()
        return {
          railRight: railBox.right,
          headingLeft: headingBox.left,
          headingTop: headingBox.top,
        }
      })

      expect(layout).not.toBeNull()
      if (!layout) throw new Error(`Desktop module layout was not measured at ${viewport.width}px`)
      expect(layout.headingLeft).toBeGreaterThanOrEqual(layout.railRight)
      expect(layout.headingTop).toBeLessThan(220)
    }
  })

  test("keeps compact module navigation at tablet width", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto("/modules/topic-2-the-moderator-role/5")

    const sideRail = page.getByRole("complementary", {
      name: "Topic 2: The Moderator Role step navigation",
    })
    const steps = page.getByRole("list", { name: /step completion status$/ })
    const keyAspects = steps.getByRole("button", { name: /Key aspects/ })

    await expect(sideRail).toBeHidden()
    await expect(steps).toBeVisible()
    await keyAspects.focus()
    await expect(keyAspects).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/topic-2-the-moderator-role\/3\/?$/)
    await expectNoHorizontalOverflow(page)
  })

  test("404s on an invalid or out-of-range step segment", async ({ page }) => {
    const response = await page.goto("/modules/topic-1-overview/invalid")

    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole("heading", { name: "We could not find that page" })
    ).toBeVisible()
    await expectNoAccessibilityViolations(page)
  })

  test("announces in-topic navigation through the visible H1 and current step", async ({
    page,
  }) => {
    await page.goto("/modules/topic-1-overview")

    const firstHeading = page.getByRole("heading", { level: 1 })
    await expect(firstHeading).toHaveCount(1)
    await expect(firstHeading).toHaveText("Topic 1: Overview")
    await expect(firstHeading).not.toBeFocused()

    await page.getByRole("button", { name: "Next", exact: true }).click()
    const nextHeading = page.getByRole("heading", {
      level: 1,
      name: "Topic 1: Overview - Introduction",
    })
    await expect(nextHeading).toBeFocused()

    const currentStep = page.locator(
      'nav[aria-label="Topic 1: Overview steps"] button[aria-current="step"]'
    )
    await expect(currentStep).toContainText("Topic 1: Overview - Introduction")
    await expect(currentStep).toHaveAttribute("aria-current", "step")
    await expect(
      page.getByText(/^(title|html|accordion|media|reflection)$/)
    ).toHaveCount(0)
  })

  test("announces the new page heading without the site name suffix", async ({ page }) => {
    await page.goto("/")
    await followMainNavigation(page, "Glossary")
    await expect(page).toHaveURL(/\/glossary/)

    await expect(page.getByTestId("route-announcer")).toHaveText(
      (await page.getByRole("heading", { level: 1 }).innerText()).trim()
    )
    await expect(page.getByTestId("route-announcer")).not.toContainText("Moderator Training")
    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .querySelector("next-route-announcer")
            ?.shadowRoot?.getElementById("__next-route-announcer__")
            ?.getAttribute("aria-live")
        )
      )
      .toBe("off")
  })

  test("resumes the exact saved step in a new browser page", async ({ page, context }) => {
    await page.goto("/modules/topic-1-overview/3")
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain("PG1717669555498")

    await page.close()
    const resumedPage = await context.newPage()
    await resumedPage.goto("/")
    const resume = resumedPage.getByRole("link", { name: "Resume learning" })
    await expect(resume).toHaveAttribute(
      "href",
      "/modules/topic-1-overview/3/"
    )
    await resume.click()
    await expect(resumedPage).toHaveURL(/topic-1-overview\/3\/?$/)
  })

  test("does not complete a topic when skipping to its end screen", async ({ page }) => {
    await page.goto("/modules/topic-1-overview/4")
    await page.goto("/")
    await expect(page.getByText("0 of 10 topics complete")).toBeVisible()

    await page.goto("/modules/topic-1-overview/5")
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain('"completedTopicIds":[]')
    await page.goto("/")
    await expect(page.getByText("0 of 10 topics complete")).toBeVisible()

    await page.goto("/modules/topic-1-overview/5")
    await page.getByRole("button", { name: "Next module" }).click()
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain('"completedTopicIds":[]')
    await page.goto("/")
    await expect(page.getByText("0 of 10 topics complete")).toBeVisible()

    await page.goto("/modules/topic-1-overview")
    for (let index = 0; index < 4; index += 1) {
      await page.getByRole("button", { name: "Next", exact: true }).click()
    }
    await page.getByRole("button", { name: "Next module" }).click()
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain('"completedTopicIds":["topic-1-overview"]')
    await page.goto("/")
    await expect(page.getByText("1 of 10 topics complete")).toBeVisible()
    await expect(page.getByRole("complementary", { name: "Course progress" })).toContainText(
      "10% of topics complete"
    )
  })

  test("confirms reset and keeps private reflection text", async ({ page }) => {
    await page.goto("/modules/topic-1-overview")
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await page
      .getByLabel("What do I hope to gain from this training course?")
      .fill("Keep this private reflection.")
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain("Keep this private reflection.")
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await page.getByRole("button", { name: "Next module" }).click()
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain('"completedTopicIds":["topic-1-overview"]')
    await page.goto("/")
    await expect(page.getByText("1 of 10 topics complete")).toBeVisible()

    await page.getByRole("button", { name: "Reset course progress" }).last().click()
    const dialog = page.getByRole("dialog", { name: "Reset course progress?" })
    await expect(dialog).toContainText("Your private reflection text will be kept.")
    await expectNoAccessibilityViolations(page)
    await dialog.getByRole("button", { name: "Cancel" }).click()
    await expect(page.getByText("1 of 10 topics complete")).toBeVisible()

    await page.getByRole("button", { name: "Reset course progress" }).last().click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole("button", { name: "Reset course progress" }).click({ force: true })
    await expect(page.getByText("0 of 10 topics complete")).toBeVisible()
    const stored = await page.evaluate((key) => window.localStorage.getItem(key), progressKey)
    expect(stored).toContain("Keep this private reflection.")
    expect(stored).not.toContain("topic-1-overview\":[\"PG")
  })

  test("migrates legacy progress into the versioned ipof namespace", async ({ page }) => {
    await page.evaluate(
      ({ currentKey, legacyKey, moduleSlug, stepIds }) => {
        window.localStorage.removeItem(currentKey)
        window.localStorage.setItem(
          legacyKey,
          JSON.stringify({
            completedStepIds: { [moduleSlug]: stepIds },
            lastModuleSlug: moduleSlug,
            lastStepId: stepIds[stepIds.length - 1],
            reflectionDrafts: { private: "Migrated reflection" },
          })
        )
      },
      {
        currentKey: progressKey,
        legacyKey: legacyProgressKey,
        moduleSlug: "topic-1-overview",
        stepIds: [
          "PG1696930888397",
          "PG1693911530901",
          "PG1717669555498",
          "PG1723037526262",
          "PG1696326671423",
        ],
      }
    )

    await page.reload()
    await expect(page.getByText("1 of 10 topics complete")).toBeVisible()
    await expect(page.getByText("Saved progress was updated")).toBeVisible()
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain('"schemaVersion":1')
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), legacyProgressKey))
      .toBeNull()
  })

  test("keeps the course usable when browser storage is unavailable", async ({ page }) => {
    await page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException("Storage blocked", "SecurityError")
      }
      Object.defineProperties(Storage.prototype, {
        getItem: { configurable: true, value: blocked },
        setItem: { configurable: true, value: blocked },
        removeItem: { configurable: true, value: blocked },
      })
    })

    await page.goto("/modules/topic-1-overview/4")
    await expect(page.getByText("Progress cannot be saved in this browser")).toBeVisible()
    await expect(page.getByRole("heading", { name: "Topic 1: Overview" }).first()).toBeVisible()
    await page
      .getByLabel("What do I hope to gain from this training course?")
      .fill("This remains available in memory.")
    await expect(
      page.getByRole("region", { name: "Self-reflection" }).getByRole("status")
    ).toContainText("Not saved. Browser storage is unavailable.")
    await expectNoAccessibilityViolations(page)
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(page).toHaveURL(/\/5/)
  })

  test("browses, filters and clears the compact glossary index", async ({ page }) => {
    await page.goto("/glossary")

    await expect(page.getByRole("heading", { name: "Symbols" })).toBeVisible()
    await expect(page.locator("dt").filter({ hasText: /^#$/ })).toBeVisible()
    const moderatorIndexLink = page.getByRole("link", {
      name: "Go to M glossary terms",
    })
    await moderatorIndexLink.focus()
    await moderatorIndexLink.press("Enter")
    await expect(page.getByRole("heading", { name: "M", exact: true })).toBeFocused()

    await page.getByLabel("Search glossary").fill("moderator")
    await expect(page.getByRole("status")).toHaveText("4 results")
    await expect(page.locator("dt").filter({ hasText: /^Moderator$/ })).toBeVisible()
    await expect(page.getByText("Avatar", { exact: true })).toHaveCount(0)
    await expect(
      page.getByLabel("A has no matching terms")
    ).toHaveAttribute("aria-disabled", "true")

    const definitionMeasure = await page.locator("dd").first().evaluate((element) => ({
      width: element.getBoundingClientRect().width,
      maxWidth: getComputedStyle(element).maxWidth,
    }))
    expect(definitionMeasure.maxWidth).not.toBe("none")
    expect(definitionMeasure.width).toBeLessThanOrEqual(700)

    await page.getByLabel("Search glossary").fill("not-a-course-term")
    await expect(page.getByRole("status")).toHaveText("0 results")
    await expect(page.getByRole("heading", { name: "No matching terms" })).toBeVisible()
    await expectNoAccessibilityViolations(page)

    await page.getByRole("button", { name: "Clear search" }).click()
    await expect(page.getByLabel("Search glossary")).toBeFocused()
    await expect(page.getByRole("status")).toHaveText("29 terms")
    await expect(page.getByRole("heading", { name: "Symbols" })).toBeVisible()
    await expectNoHorizontalOverflow(page)
    await expectNoAccessibilityViolations(page)
  })

  test("preserves the exact learning step in browser history when visiting the glossary", async ({
    page,
  }) => {
    await page.goto("/modules/topic-4-mental-health-on-online-forums/12")
    await followMainNavigation(page, "Glossary")
    await expect(page).toHaveURL(/\/glossary\/?$/)

    await page.goBack()
    await expect(page).toHaveURL(/topic-4-mental-health-on-online-forums\/12\/?$/)
    await page.goForward()
    await expect(page).toHaveURL(/\/glossary\/?$/)
  })

  test("finishes topic 10 without a navigation dead end", async ({ page }) => {
    await page.goto("/modules/topic-10-course-summary/6")

    await page.getByRole("button", { name: "Finish and return home" }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(
      page.getByRole("heading", { name: "Mental Health Forum Moderator Toolkit" })
    ).toBeVisible()
  })

  test("shows resources and source module links", async ({ page }) => {
    await page.goto("/resources")

    await expect(page.getByRole("heading", { name: "Resources", exact: true })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Downloads" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Further reading" })).toBeVisible()
    await expect(page.getByRole("navigation", { name: "Page scroller" })).toHaveCount(0)
    await expect(page.getByRole("link", { name: /Topic/ }).first()).toBeVisible()
    const localDownload = page
      .getByRole("listitem")
      .filter({ hasText: "Five Ways to Wellbeing" })
    await expect(localDownload).toContainText("PDF · 367 KB")
    const sourceTopicLink = localDownload.getByRole("link", { name: /Topic 4/ })
    await expect(sourceTopicLink).toHaveAttribute(
      "href",
      /\/modules\/topic-4-mental-health-on-online-forums\/3\/?#resource-PG1722412595115$/
    )
    await expect(localDownload.getByRole("link", { name: "Download" })).toHaveAttribute(
      "href",
      "/downloads/five-ways-to-wellbeing.pdf"
    )
    await expect(
      localDownload.getByRole("link", { name: "Download" })
    ).not.toHaveAttribute("target", "_blank")

    const externalResource = page
      .getByRole("listitem")
      .filter({ hasText: "NHS mental health treatments" })
    const externalLink = externalResource.getByRole("link", { name: "Open" })
    await expect(externalLink).toHaveAttribute("target", "_blank")
    await expect(externalLink).toHaveAttribute("rel", "noopener noreferrer")
    await expect(page.getByText(/^https?:\/\//)).toHaveCount(0)
    await expectNoAccessibilityViolations(page)
  })

  test("provides an accessible HTML equivalent beside a local PDF", async ({ page }) => {
    // React streaming can retain hidden HTML buffers outside the rendered main.
    await page.goto("/modules/topic-4-mental-health-on-online-forums/3")

    await expect(
      page.locator("#main-content").getByText("An accessible version of this image is available here:", {
        exact: false,
      })
    ).toBeVisible()
    const accessibleVersionLink = page.getByRole("link", {
      name: "Five Ways to Wellbeing accessible version",
    })
    await expect(accessibleVersionLink).toHaveAttribute(
      "href",
      "#resource-PG1722412595115"
    )
    await accessibleVersionLink.click()
    await expect(page).toHaveURL(
      /\/modules\/topic-4-mental-health-on-online-forums\/3\/?#resource-PG1722412595115$/
    )

    await expect(page.locator("#main-content").getByText("PDF · 367 KB")).toBeVisible()
    const download = page.getByRole("link", { name: "Download PDF" })
    await expect(download).toHaveAttribute(
      "href",
      "/downloads/five-ways-to-wellbeing.pdf"
    )
    await expect(download).toHaveAttribute("download", "")

    await expect(
      page.getByRole("button", { name: "Read the accessible version" })
    ).toHaveAttribute("aria-expanded", "true")
    const supportingResources = page.getByRole("region", {
      name: "Supporting resources",
    })
    await expect(
      supportingResources.getByRole("heading", {
        name: "Five Ways to Wellbeing",
        exact: true,
      })
    ).toBeVisible()
    await expect(page.locator("#main-content").getByText(/Make time to connect with friends/)).toBeVisible()
    await expectNoAccessibilityViolations(page)
  })

  test("keeps linked PDF support material out of the sequential course steps", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto("/modules/topic-10-course-summary/4")

    const entryForm = page.getByRole("link", {
      name: "Community of Practice Entry Form",
    })
    await expect(entryForm).toHaveAttribute(
      "href",
      /^https:\/\/forms\.cloud\.microsoft\/Pages\/ResponsePage\.aspx\?id=/
    )
    await expect(entryForm).toHaveAttribute("target", "_blank")
    await expect(
      page.getByText("Joining Instructions for Community of Practice")
    ).toHaveCount(0)
    await expect(page.getByText("Reset Password for Community of Practice")).toHaveCount(
      0
    )

    await page.goto("/modules/topic-10-course-summary")
    const steps = page.getByRole("list", { name: /step completion status$/ })
    await expect(steps.getByRole("button")).toHaveCount(6)
    await expect(steps.getByRole("button", { name: /Joining Instructions|Reset Password/ })).toHaveCount(0)
    await expectNoAccessibilityViolations(page)
  })

  test("provides playable media without autoplay and an accessible transcript", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto("/modules/topic-1-overview/3")

    const steps = page.getByRole("list", { name: /step completion status$/ })
    await expect(steps.getByRole("button")).toHaveCount(5)
    await expect(steps.getByRole("button", { name: /Introductory Animation/ })).toHaveCount(1)
    const video = page.locator("#main-content video")
    await expect(video).toBeVisible()
    await expect(video).toHaveAccessibleName("Topic 1: Overview - Introductory Animation")
    await expect(video).toHaveAttribute("controls", "")
    await expect(video).not.toHaveAttribute("autoplay", /.*/)
    await expect(video).toHaveAttribute("src", "/media/videos/overview.mp4")
    await expect(video.locator("track[kind=captions]")).toHaveAttribute(
      "src",
      "/media/captions/overview.en.vtt"
    )
    await expect(page.locator("#main-content iframe")).toHaveCount(0)
    await video.focus()
    await expect(video).toBeFocused()

    await page.getByRole("button", { name: "Transcript" }).click()
    await expect(page.locator("#main-content").getByText("Welcome to our moderator training overview.")).toBeVisible()
  })

  test("restores the positive and negative forum impacts without empty steps", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto("/modules/topic-4-mental-health-on-online-forums/9")

    const steps = page.getByRole("list", { name: /step completion status$/ })
    await expect(steps.getByRole("button")).toHaveCount(16)
    await expect(steps.getByRole("button", { name: /Topic 4: Animation/ })).toHaveCount(1)
    await expect(page.locator("#main-content").getByText("Feeling understood", { exact: true })).toBeVisible()
    await expect(
      page.locator("#main-content").getByText("Having the opportunity to help others - and feeling good about this")
    ).toBeVisible()
    await expectNoAccessibilityViolations(page)
    await expectNoHorizontalOverflow(page)

    await page.getByRole("button", { name: "Next", exact: true }).click()
    await expect(page).toHaveURL(/\/10/)
    await expect(page.locator("#main-content").getByText("Being misinformed", { exact: true })).toBeVisible()
    await expect(
      page.locator("#main-content").getByText("Worrying about other people in the forum", { exact: true })
    ).toBeVisible()
    await expectNoAccessibilityViolations(page)
  })

  test("embeds the approved eStream video and provides a transcript", async ({
    page,
  }) => {
    await page.goto(
      "/modules/topic-4-mental-health-on-online-forums/4"
    )

    await expect(page.locator("#main-content audio")).toHaveCount(0)
    await expect(
      page.locator("#main-content").getByTitle("Topic 4: Five Ways to Wellbeing Animation")
    ).toHaveAttribute(
      "src",
      "https://estream.lancaster.ac.uk/Embed.aspx?id=66040&code=dx~PJWAMgDtdChyhRIOwqXcejTEOVUeKr"
    )
    await expect(
      page.getByRole("link", { name: "Open the video on Lancaster eStream" })
    ).toHaveAttribute(
      "href",
      "https://estream.lancaster.ac.uk/View.aspx?id=66040~5d~uUTFHGgELN&saml=1"
    )

    await page.getByRole("button", { name: "Transcript" }).click()
    await expect(page.locator("#main-content").getByText(/Many of us know the value of talking with others/)).toBeVisible()
  })

  test("offers a direct download when local media playback fails", async ({ page }) => {
    await page.route("**/media/videos/overview.mp4", (route) => route.abort())
    await page.goto("/modules/topic-1-overview/3")

    await expect(page.getByText("Media could not be loaded")).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Download the media file instead" })
    ).toHaveAttribute("href", "/media/videos/overview.mp4")
    await expect(page.getByRole("button", { name: "Transcript" })).toBeVisible()
  })

  test("renders migrated accordions and slide sets as keyboard-operable sections", async ({
    page,
  }) => {
    await page.goto("/modules/topic-1-overview/2")

    const accordionTrigger = page.getByRole("button", {
      name: "Why are we offering it?",
    })
    await expect(accordionTrigger).toHaveAttribute("aria-expanded", "false")
    await accordionTrigger.focus()
    await page.keyboard.press("Enter")
    await expect(accordionTrigger).toHaveAttribute("aria-expanded", "true")
    await expect(page.locator("#main-content").getByText(/Moderators play a crucial role/)).toBeVisible()

    const contentTrigger = page.getByRole("button", { name: "The content" })
    await contentTrigger.click()
    const glossaryLink = page.getByRole("link", { name: "view the glossary of terms" })
    await expect(glossaryLink).toHaveAttribute("href", "/glossary")
    await glossaryLink.click()
    await expect(page).toHaveURL(/\/glossary\/?$/)

    await page.goto("/modules/topic-8-encouraging-activity/3")
    await expect(page.locator("#main-content").getByText("Open each section below for ideas")).toBeVisible()
    await expect(page.locator("#main-content").getByText(/window on the right/i)).toHaveCount(0)
    const slideTrigger = page.getByRole("button", { name: "Do a poll or quiz" })
    await slideTrigger.click()
    await expect(page.locator("#main-content").getByText(/brief survey, where users vote/)).toBeVisible()
    await expectNoAccessibilityViolations(page)
  })

  test("provides an accessible interactive text explorer for the emotions diagram", async ({
    page,
  }) => {
    await page.goto("/modules/topic-4-mental-health-on-online-forums/12")

    await expect(page.getByRole("img", { name: "Emotions colour wheel" })).toBeVisible()
    const tools = page.getByRole("complementary", { name: "Learning tools" })
    const explorer = tools.getByRole("region", { name: "Explore the wheel as text" })
    await expect(explorer).toBeVisible()
    await expect(explorer.getByText(/Private activity/)).toBeVisible()
    await expect(
      page.getByText("Read the complete emotion wheel text list")
    ).toHaveCount(0)

    await page.getByRole("button", { name: "View large wheel" }).click()
    const dialog = page.getByRole("dialog", { name: "Emotion wheel, full size" })
    await expect(dialog).toBeVisible()
    await expectWithinViewport(page, dialog)
    await expectWithinViewport(
      page,
      dialog.getByRole("img", { name: "Emotions colour wheel" })
    )
    await expectNoHorizontalOverflow(page)
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()

    await explorer.getByRole("button", { name: "Angry" }).click()
    await expect(explorer.getByText("Broad feeling: Angry")).toBeVisible()
    await expect(explorer.getByText(/strong displeasure/).first()).toBeVisible()
    await expect(explorer.getByRole("button", { name: "Bad" })).toHaveCount(0)
    await explorer.getByRole("button", { name: "Let down" }).click()
    await expect(explorer.getByText("Angry > Let down")).toBeVisible()
    await expect(explorer.getByText(/did not meet your needs/).first()).toBeVisible()
    await expect(explorer.getByRole("button", { name: "Let down" })).toHaveCount(0)
    await explorer.getByRole("button", { name: "Resentful" }).click()
    await expect(explorer.getByRole("status")).toContainText(
      "Feeling angry about having to accept something or someone you dislike."
    )

    await expectNoAccessibilityViolations(page)
    await expectNoHorizontalOverflow(page)
  })

  test("supports a keyboard-only opinion activity and sends final questions to the quiz", async ({
    page,
  }) => {
    await page.goto("/modules/topic-4-mental-health-on-online-forums/14")

    const choices = page.getByRole("radio")
    await expect(choices).toHaveCount(4)
    const feedback = page.getByRole("status")
    await expect(feedback).toBeHidden()
    await choices.first().focus()
    await page.keyboard.press("ArrowDown")
    await expect(choices.nth(1)).toBeChecked()
    await expect(feedback).toContainText("where could you find more resources")
    await expect(choices.nth(1)).toBeFocused()
    await expectNoAccessibilityViolations(page)

    await page.goto("/modules/topic-10-course-summary/5")
    await expect(page.getByRole("link", { name: "Go to final quiz" })).toHaveCount(0)
    await page.goto("/modules/topic-10-course-summary/6")
    await page.getByRole("link", { name: "Go to final quiz" }).click()
    await expect(page.getByRole("heading", { name: "Quiz and Feedback" })).toBeVisible()
  })

  test("limits private reflection answers by characters and lines", async ({ page }) => {
    await page.goto("/modules/topic-2-the-moderator-role/5")

    const firstPrompt = "How does this fit with your role as a moderator and understanding of the role?"
    const firstReflection = page.getByLabel(firstPrompt)
    await expect(firstReflection).toHaveAttribute("maxlength", "2000")
    await expect(firstReflection).toHaveAttribute("rows", "8")
    await expect(page.getByText("0 of 2000 characters, 0 of 25 lines").first()).toBeVisible()

    await firstReflection.fill("a".repeat(2050))
    await expect(firstReflection).toHaveValue("a".repeat(2000))
    await expect(page.getByText("2000 of 2000 characters, 1 of 25 lines")).toBeVisible()

    const tooManyLines = Array.from({ length: 30 }, (_, index) => `Line ${index + 1}`).join("\n")
    await firstReflection.fill(tooManyLines)
    await expect(firstReflection).toHaveValue(
      Array.from({ length: 25 }, (_, index) => `Line ${index + 1}`).join("\n")
    )
    await expect(page.getByText("190 of 2000 characters, 25 of 25 lines")).toBeVisible()
  })

  test("persists, exports and safely clears multiple private reflections", async ({ page }) => {
    const externalRequests: string[] = []
    page.on("request", (request) => {
      if (new URL(request.url()).origin !== "http://127.0.0.1:3100") {
        externalRequests.push(request.url())
      }
    })
    await page.goto("/modules/topic-2-the-moderator-role/5")

    const firstPrompt = "How does this fit with your role as a moderator and understanding of the role?"
    const secondPrompt = "What experiences do you bring to the role?"
    const firstReflection = page.getByLabel(firstPrompt)
    const secondReflection = page.getByLabel(secondPrompt)
    await firstReflection.fill("<script>Private reflection</script>")
    await secondReflection.fill("Build a safer and more supportive moderation practice.")
    await expect(page.getByRole("status")).toContainText("Saved in this browser.")
    await page.reload()
    await expect(firstReflection).toHaveValue("<script>Private reflection</script>")
    await expect(secondReflection).toHaveValue(
      "Build a safer and more supportive moderation practice."
    )

    const stored = await page.evaluate((key) => window.localStorage.getItem(key), progressKey)
    expect(stored).toContain("<script>Private reflection</script>")
    expect(stored).toContain("Build a safer and more supportive moderation practice.")
    expect(externalRequests).toEqual([])

    const formatSelect = page.getByLabel("Download format")
    await expect(formatSelect.locator("option")).toHaveCount(2)

    const downloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Download answers" }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe(
      "topic-2-the-moderator-role-reflection.txt"
    )
    const downloadPath = await download.path()
    expect(downloadPath).not.toBeNull()
    const downloadedText = await readFile(downloadPath as string, "utf8")
    expect(downloadedText).toContain("Mental Health Forum Moderator Training Toolkit")
    expect(downloadedText).toContain("Topic: Topic 2: The Moderator Role")
    expect(downloadedText).toContain(`Prompt 1\n${firstPrompt}`)
    expect(downloadedText).toContain("<script>Private reflection</script>")
    expect(downloadedText).not.toContain("<html")

    await formatSelect.selectOption("pdf")
    const pdfDownloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Download answers" }).click()
    const pdfDownload = await pdfDownloadPromise
    expect(pdfDownload.suggestedFilename()).toBe(
      "topic-2-the-moderator-role-reflection.pdf"
    )
    const pdfPath = await pdfDownload.path()
    expect(pdfPath).not.toBeNull()
    const downloadedPdf = await readFile(pdfPath as string, "latin1")
    expect(downloadedPdf).toContain("%PDF-1.4")
    expect(downloadedPdf).toContain("Mental Health Forum Moderator Training Toolkit")
    expect(downloadedPdf).toContain("<script>Private reflection</script>")

    await page.getByRole("button", { name: "Clear this answer" }).first().click()
    const clearOneDialog = page.getByRole("dialog", {
      name: "Clear this reflection answer?",
    })
    await expect(clearOneDialog.getByRole("button", { name: "Cancel" })).toBeFocused()
    await expectNoAccessibilityViolations(page)
    await clearOneDialog.getByRole("button", { name: "Cancel" }).click()
    await expect(firstReflection).toHaveValue("<script>Private reflection</script>")

    await page.getByRole("button", { name: "Clear this answer" }).first().click()
    await clearOneDialog.getByRole("button", { name: "Clear answer" }).click()
    await expect(firstReflection).toHaveValue("")
    await expect(secondReflection).toHaveValue(
      "Build a safer and more supportive moderation practice."
    )

    await expect(page.getByRole("button", { name: "Mark reflection complete" })).toHaveCount(0)
    await page.getByRole("button", { name: "Next", exact: true }).click()
    await page.getByRole("button", { name: "Previous", exact: true }).click()
    await page.getByRole("button", { name: "Clear all reflections" }).click()
    const clearAllDialog = page.getByRole("dialog", {
      name: "Clear all reflection answers?",
    })
    await expect(clearAllDialog).toContainText(
      "Your course progress and quiz result will not change."
    )
    await clearAllDialog.getByRole("button", { name: "Clear all reflections" }).click()
    await expect(secondReflection).toHaveValue("")
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .toContain('"PG1711021569158"')
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), progressKey))
      .not.toContain("Build a safer and more supportive moderation practice.")
  })

  test("completes the ten-question local final quiz with accessible feedback", async ({ page }) => {
    await page.goto("/quiz")
    await expectNoAccessibilityViolations(page)

    const correctAnswers = [
      ["The identification of a hazard, the likelihood of the hazard occurring and the impact."],
      ["A process which a moderator can follow to help categorise a concern"],
      ["To ensure that if there was a risk on a forum"],
      [
        "An instance where there is difficulty related to unacceptable forum behaviour.",
        "Technical issues with a forum site.",
        "Listening to others on forums and giving support.",
      ],
      ["To avoid having to be honest about how they feel."],
      ["Engaging with social media."],
      ["Feeling what (we imagine) another person feels."],
      [
        "Before sending a response, read the text aloud",
        "Review previous posts by other moderators",
        "Discuss the post with another moderator",
      ],
      [
        "By recognising the user’s difficulties",
        "By sharing approved signposting resources",
        "By replying with a recent article",
        "By asking other users to share",
      ],
    ]

    for (const [questionIndex, answers] of correctAnswers.entries()) {
      const question = page.locator("fieldset").nth(questionIndex)
      for (const answer of answers) {
        await question.getByText(answer, { exact: false }).click()
      }
      await question.getByRole("button", { name: "Check answer" }).click()
      await expect(question.getByRole("status")).toBeFocused()
      await expect(question.getByRole("heading", { name: "Correct" })).toBeVisible()
      await expect(page.getByText(`${questionIndex + 1} out of 10 questions checked`)).toBeVisible()
    }

    await expect(page.getByText("Question 10:")).toHaveCount(0)

    const matching = page.locator("fieldset").nth(9)
    await expect(matching.getByRole("combobox")).toHaveCount(0)
    await expectNoHorizontalOverflow(page)
    await chooseQ10Match(matching, 0, "PG1723109857354")
    await chooseQ10Match(matching, 1, "PG1723109913406")
    await chooseQ10Match(matching, 2, "PG1723110041485")
    await matching.getByRole("button", { name: "Check matches" }).click()

    const certificate = page.getByRole("region", {
      name: "Certificate of recognition",
    })
    await expect(certificate).toBeFocused()
    await expect(certificate).toContainText("Certificate of recognition")
    await expect(certificate).toContainText("10 out of 10")
    await expectNoHorizontalOverflow(page)
    await expect(certificate).toContainText(
      await page.evaluate(() =>
        new Intl.DateTimeFormat("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date())
      )
    )
    await expect(certificate.locator("img").first()).toHaveAttribute(
      "src",
      "/course-assets/ipof-logo.jpg"
    )
    await expect(certificate.locator("img").nth(1)).toHaveAttribute(
      "src",
      "/illustrations/lancaster-university.png"
    )

    const downloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Download certificate" }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe(
      "mental-health-forum-moderator-training-certificate.html"
    )
    const downloadedCertificatePath = await download.path()
    expect(downloadedCertificatePath).not.toBeNull()
    const downloadedCertificate = await readFile(downloadedCertificatePath!, "utf8")
    expect(downloadedCertificate).toContain("Mental Health Forum Moderator Training")
    expect(downloadedCertificate).toContain("10 out of 10")
    expect(downloadedCertificate).toContain("data:image/jpeg;base64")

    await page.evaluate(() => {
      const testWindow = window as Window & { certificatePrintCalled?: boolean }
      testWindow.certificatePrintCalled = false
      window.print = () => {
        testWindow.certificatePrintCalled = true
      }
    })
    await page.getByRole("button", { name: "Print or save as PDF" }).click()
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as Window & { certificatePrintCalled?: boolean })
              .certificatePrintCalled
        )
      )
      .toBe(true)

    await page.getByRole("button", { name: "Review answers" }).click()
    await expect(page.locator("fieldset")).toHaveCount(10)
    await expect(
      page.getByRole("heading", { level: 1, name: "Quiz and Feedback" })
    ).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    const quizCompleteAlert = page
      .locator('[data-slot="alert"]')
      .filter({ hasText: "You scored 10 out of 10" })
    await expect(quizCompleteAlert).toContainText("You scored 10 out of 10")
    await expect(page.locator("fieldset").first().getByRole("heading", { name: "Correct" }))
      .toBeVisible()
    await expect(certificate).toHaveCount(0)
    await page.getByRole("button", { name: "View certificate" }).click()
    await expect(certificate).toBeFocused()

    await expectNoAccessibilityViolations(page)
    const stored = await page.evaluate((key) => window.localStorage.getItem(key), progressKey)
    expect(stored).toContain("quizAttempt")
    expect(stored).not.toContain("PG172312")
    expect(stored).not.toContain("matchSelections")

    await page.reload()
    await expect(certificate).toBeVisible()
    await page.getByRole("button", { name: "Retake quiz" }).click()
    await page
      .getByRole("dialog", { name: "Retake the quiz?" })
      .getByRole("button", { name: "Start retake" })
      .click()
    await expect(page.locator("fieldset")).toHaveCount(10)
  })

  test("keeps quiz group names short so options do not repeat the question", async ({ page }) => {
    await page.goto("/quiz")

    const firstQuestion = page.getByRole("group", { name: "Question 1 of 10" })
    await expect(firstQuestion).toBeVisible()
    await expect(firstQuestion).toHaveAccessibleDescription(/^1\. .+Select one answer\.$/)
    await expect(firstQuestion.getByRole("heading", { level: 2 })).toHaveText(/^1\. /)

    const matching = page.getByRole("group", { name: "Question 10 of 10" })
    await expect(matching.getByRole("radiogroup", { name: "Responses for situation a" }))
      .toHaveAccessibleDescription(/^a\. /)
  })

  test("announces quiz button results and keeps focus on the quiz", async ({ page }) => {
    await page.goto("/quiz")

    const firstQuestion = page.getByRole("group", { name: "Question 1 of 10" })
    await firstQuestion.getByRole("radio").first().check()
    await firstQuestion.getByRole("button", { name: "Check answer" }).click()
    await firstQuestion.getByRole("button", { name: "Retry question" }).click()

    await expect(firstQuestion.getByRole("radio").first()).toBeFocused()
    const announcer = page.locator('[aria-live="polite"]').filter({
      hasText: "Question 1 cleared. Choose your answer again.",
    })
    await expect(announcer).toHaveCount(1)

    await page.getByRole("button", { name: "Restart whole quiz" }).click()
    await expect(page.getByRole("heading", { level: 1, name: "Quiz and Feedback" })).toBeFocused()
    await expect(
      page.locator('[aria-live="polite"]').filter({ hasText: "Quiz restarted." })
    ).toHaveCount(1)
  })

  test("explains an incomplete answer on final quiz question 9", async ({ page }) => {
    await page.goto("/quiz")

    const questionNine = page.locator("fieldset").nth(8)
    await questionNine
      .getByText("By recognising the user’s difficulties", { exact: false })
      .click()
    await questionNine.getByRole("button", { name: "Check answer" }).click()

    const feedback = questionNine.getByRole("status")
    await expect(feedback).toBeFocused()
    await expect(feedback.getByRole("heading", { name: "Not quite" })).toBeVisible()
    await expect(feedback).toContainText("Not quite")
    await expect(feedback).toContainText(
      "This question needs every appropriate response. You missed 3 correct options."
    )
  })

  test("moves Q10 response cards between situations without manual deselection", async ({
    page,
  }) => {
    await page.goto("/quiz")

    const matching = page.locator("fieldset").nth(9)
    await chooseQ10Match(matching, 0, "PG1723109857354")
    await expect(
      matching
        .locator('[data-testid="match-situation-1"]')
        .getByRole("radio", { name: q10ResponseTextById.PG1723109857354 })
    ).toBeChecked()
    await expect(
      matching
        .locator('[data-testid="match-situation-2"]')
        .getByRole("radio", { name: q10ResponseTextById.PG1723109857354 })
    ).toHaveAccessibleName(/\(currently used for situation a\)$/)

    await chooseQ10Match(matching, 1, "PG1723109857354")
    await expect(
      page.locator('[aria-live="polite"]').filter({
        hasText: "This response was removed from situation a.",
      })
    ).toHaveCount(1)

    await expect(
      matching
        .locator('[data-testid="match-situation-1"]')
        .getByRole("radio", { name: q10ResponseTextById.PG1723109857354 })
    ).not.toBeChecked()
    await expect(
      matching
        .locator('[data-testid="match-situation-2"]')
        .getByRole("radio", { name: q10ResponseTextById.PG1723109857354 })
    ).toBeChecked()
    await expect(matching.getByRole("button", { name: "Check matches" })).toBeDisabled()
  })

  test("limits the matching question to three attempts and reveals the answers", async ({ page }) => {
    await page.goto("/quiz")

    const matching = page.locator("fieldset").nth(9)
    const wrongOrder = [
      "PG1723109913406",
      "PG1723110041485",
      "PG1723109857354",
    ]

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      for (const [index, optionId] of wrongOrder.entries()) {
        await chooseQ10Match(matching, index, optionId)
      }
      await matching.getByRole("button", { name: "Check matches" }).click()
      await expect(matching.getByText(`Attempt ${attempt} of 3`)).toBeVisible()
    }

    await expect(matching.getByText("Correct response:", { exact: false })).toHaveCount(3)
    await expect(matching.getByRole("button", { name: "Retry question 10" })).toBeVisible()
  })

  test("opens mobile navigation", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile navigation is covered in the mobile project")

    await page.goto("/")
    const trigger = page.getByRole("button", { name: "Open navigation" })
    await trigger.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(page.getByRole("link", { name: "Resources" })).toBeVisible()
    await expectNoAccessibilityViolations(page)
    await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(
      true
    )

    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    await page.goto("/modules/topic-1-overview")
    const steps = page.getByRole("list", { name: /step completion status$/ })
    await expect(steps).toBeVisible()
    await steps.getByRole("button").nth(1).click()
    await expect(page).toHaveURL(/topic-1-overview\/2\/?$/)
  })

  test("integrates trailing course images with nearby text across modules", async ({
    page,
  }) => {
    const integratedImagePages = [
      {
        route: "/modules/topic-3-moderator-support/2",
        text: "The moderator role can be rewarding",
        imageSrc: "/course-assets/topic3-intro.png",
      },
      {
        route: "/modules/topic-4-mental-health-on-online-forums/5",
        text: "Sometimes the five ways to wellbeing are not enough",
        imageSrc: "/course-assets/topic4-extra-help.png",
      },
      {
        route: "/modules/topic-6-managing-risk/2",
        text: "As a moderator, it is important to review forum activity",
        imageSrc: "/course-assets/2yellowhands.svg",
      },
      {
        route: "/modules/topic-7-managing-challenging-situations/2",
        text: "Understanding what challenges may occur on forums",
        imageSrc: "/course-assets/process.png",
      },
      {
        route: "/modules/topic-9-ongoing-learning/2",
        text: "The online world moves quickly",
        imageSrc: "/course-assets/ongoing-learning-overview-page.png",
      },
    ]

    await page.setViewportSize({ width: 1280, height: 900 })
    for (const { route, text, imageSrc } of integratedImagePages) {
      await page.goto(route)

      const integratedContent = page
        .locator(".course-prose-with-aside-image")
        .filter({ has: page.locator(`img[src="${imageSrc}"]`) })
        .first()
      const copy = integratedContent.locator(".course-prose-copy")
      const image = integratedContent.locator(`img[src="${imageSrc}"]`)

      await expect(integratedContent).toBeVisible()
      await expect(copy).toContainText(text)
      await expect(image).toBeVisible()
      await expect
        .poll(() =>
          integratedContent.evaluate(
            (element) => getComputedStyle(element).gridTemplateColumns.split(" ").length
          )
        )
        .toBeGreaterThan(1)

      const desktopLayout = await integratedContent.evaluate((element) => {
        const copyElement = element.querySelector(".course-prose-copy")
        const imageElement = element.querySelector("img")
        if (!copyElement || !imageElement) return null
        const copyBox = copyElement.getBoundingClientRect()
        const imageBox = imageElement.getBoundingClientRect()
        return {
          copyCenter: copyBox.top + copyBox.height / 2,
          imageCenter: imageBox.top + imageBox.height / 2,
          imageLeft: imageBox.left,
          copyRight: copyBox.right,
        }
      })
      expect(desktopLayout).not.toBeNull()
      if (!desktopLayout) throw new Error(`Integrated desktop layout was not measured for ${route}`)
      expect(Math.abs(desktopLayout.imageCenter - desktopLayout.copyCenter)).toBeLessThan(80)
      expect(desktopLayout.imageLeft).toBeGreaterThan(desktopLayout.copyRight)
    }

    await page.setViewportSize({ width: 390, height: 900 })
    await page.goto("/modules/topic-3-moderator-support/2")
    const mobileContent = page.locator(".course-prose-with-aside-image").first()
    await expect(mobileContent.locator('img[src="/course-assets/topic3-intro.png"]')).toBeVisible()

    const mobileLayout = await mobileContent.evaluate((element) => {
      const copyElement = element.querySelector(".course-prose-copy")
      const imageElement = element.querySelector("img")
      if (!copyElement || !imageElement) return null
      return {
        copyTop: copyElement.getBoundingClientRect().top,
        imageTop: imageElement.getBoundingClientRect().top,
      }
    })
    expect(mobileLayout).not.toBeNull()
    if (!mobileLayout) throw new Error("Integrated mobile layout was not measured")
    expect(mobileLayout.imageTop).toBeLessThan(mobileLayout.copyTop)
  })

  test("centres and enlarges module title images", async ({ page }) => {
    const titleImagePages = [
      {
        route: "/modules/welcome",
        imageSrc: "/course-assets/main-image.svg",
        sourceWidth: 390,
      },
      {
        route: "/modules/topic-1-overview",
        imageSrc: "/course-assets/topic1-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-2-the-moderator-role",
        imageSrc: "/course-assets/topic2-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-3-moderator-support",
        imageSrc: "/course-assets/topic3-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-4-mental-health-on-online-forums",
        imageSrc: "/course-assets/topic4-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-5-expressing-empathy-through-language",
        imageSrc: "/course-assets/topic5-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-6-managing-risk",
        imageSrc: "/course-assets/topic6-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-7-managing-challenging-situations",
        imageSrc: "/course-assets/topic7-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-8-encouraging-activity",
        imageSrc: "/course-assets/topic8-edit.png",
        sourceWidth: 575,
      },
      {
        route: "/modules/topic-9-ongoing-learning",
        imageSrc: "/course-assets/topic9-edit.png",
        sourceWidth: 600,
      },
      {
        route: "/modules/topic-10-course-summary",
        imageSrc: "/course-assets/course-summary.png",
        sourceWidth: 600,
      },
    ]

    await page.setViewportSize({ width: 1280, height: 900 })
    for (const { route, imageSrc, sourceWidth } of titleImagePages) {
      await page.goto(route)

      const imageBlock = page.locator(".course-title-image").first()
      const image = imageBlock.locator(`img[src="${imageSrc}"]`)
      await expect(imageBlock).toBeVisible()
      await expect(image).toBeVisible()

      const layout = await imageBlock.evaluate((element) => {
        const imageElement = element.querySelector("img")
        const moduleGrid = element.closest(".module-layout-grid")
        const separator = moduleGrid?.querySelector('[data-orientation="horizontal"]')
        if (!imageElement) return null
        if (!moduleGrid) return null
        if (!separator) return null
        const gridBox = moduleGrid.getBoundingClientRect()
        const imageBox = imageElement.getBoundingClientRect()
        const separatorBox = separator.getBoundingClientRect()
        return {
          gridCenter: gridBox.left + gridBox.width / 2,
          imageCenter: imageBox.left + imageBox.width / 2,
          imageTop: imageBox.top,
          separatorBottom: separatorBox.bottom,
          imageWidth: imageBox.width,
        }
      })
      expect(layout).not.toBeNull()
      if (!layout) throw new Error(`Title image layout was not measured for ${route}`)
      expect(Math.abs(layout.imageCenter - layout.gridCenter)).toBeLessThan(2)
      expect(layout.imageTop - layout.separatorBottom).toBeLessThan(80)
      if (sourceWidth <= 600) expect(layout.imageWidth).toBeGreaterThan(sourceWidth)
    }
  })

  test("uses compact line spacing for course text", async ({ page }) => {
    await page.goto("/modules/topic-6-managing-risk/4")

    const firstParagraph = page.locator("#main-content").getByText("A risk can be defined as:")
    await expect(firstParagraph).toBeVisible()
    await expect(page.getByRole("listitem").filter({ hasText: "The impact" })).toBeVisible()

    await page.getByRole("button", { name: "Deterioration of mental health" }).click()
    const openAccordion = page.getByRole("region").filter({
      hasText: "This could present in different ways",
    })
    await expect(openAccordion).toBeVisible()
    await expect(openAccordion.locator("br")).toHaveCount(0)

    const spacing = await firstParagraph.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        lineHeight: Number.parseFloat(style.lineHeight),
        marginTop: Number.parseFloat(style.marginTop),
      }
    })
    expect(spacing.lineHeight).toBeLessThanOrEqual(24)
    expect(spacing.marginTop).toBeLessThanOrEqual(12)

    const accordionSpacing = await openAccordion.locator(".course-prose p").first().evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        lineHeight: Number.parseFloat(style.lineHeight),
        marginTop: Number.parseFloat(style.marginTop),
      }
    })
    expect(accordionSpacing.lineHeight).toBeLessThanOrEqual(24)
    expect(accordionSpacing.marginTop).toBeLessThanOrEqual(12)

    await page.getByRole("button", { name: "Triggering language/images" }).click()
    const imageAccordion = page.getByRole("region").filter({
      hasText: "Language and images are inappropriate",
    })
    await expect(imageAccordion).toBeVisible()
    await expect(imageAccordion.locator("br")).toHaveCount(0)

    const imageAccordionLayout = await imageAccordion.evaluate((element) => {
      const content = element.querySelector(".course-prose-copy")
      const paragraph = element.querySelector(".course-prose-copy p")
      const image = element.querySelector("img")
      if (!content || !paragraph || !image) return null
      const paragraphBox = paragraph.getBoundingClientRect()
      const imageBox = image.getBoundingClientRect()
      const panelBox = content.getBoundingClientRect()
      return {
        contentWidth: panelBox.width,
        paragraphTopGap: paragraphBox.top - panelBox.top,
        imageTop: imageBox.top,
        paragraphTop: paragraphBox.top,
      }
    })
    expect(imageAccordionLayout).not.toBeNull()
    if (!imageAccordionLayout) {
      throw new Error("Triggering language accordion layout was not measured")
    }
    expect(imageAccordionLayout.paragraphTopGap).toBeLessThan(40)
    if (imageAccordionLayout.contentWidth >= 520) {
      expect(Math.abs(imageAccordionLayout.imageTop - imageAccordionLayout.paragraphTop)).toBeLessThan(24)
    }
  })

  test("reflows at 320px, 400% zoom equivalence and 200% text size", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the viewport matrix runs once in desktop Chromium")

    const routes = [
      "/",
      "/modules/topic-1-overview/3",
      "/modules/topic-2-the-moderator-role/5",
      "/modules/topic-3-moderator-support/2",
      "/modules/topic-4-mental-health-on-online-forums/12",
      "/modules/topic-4-mental-health-on-online-forums/14",
      "/modules/topic-10-course-summary/5",
      "/modules/topic-10-course-summary/6",
      "/resources",
      "/quiz",
      "/glossary",
      "/accessibility",
    ]
    const viewports = [
      { width: 320, height: 900 },
      { width: 390, height: 900 },
      { width: 768, height: 900 },
      { width: 1024, height: 900 },
      { width: 1280, height: 900 },
      { width: 1366, height: 900 },
      { width: 1440, height: 900 },
      { width: 1536, height: 900 },
    ]

    for (const viewport of viewports) {
      await page.setViewportSize(viewport)
      for (const route of routes) {
        await page.goto(route)
        await expectNoHorizontalOverflow(page)
      }
    }

    await page.setViewportSize({ width: 1280, height: 900 })
    for (const route of routes) {
      await page.goto(route)
      await page.addStyleTag({
        content: "html { font-size: 200% !important; }",
      })
      await expectNoHorizontalOverflow(page)
      if (route === "/glossary") {
        const glossaryRow = page.locator(".glossary-term-row").first()
        await expect(glossaryRow).toBeVisible()
        expect(
          await glossaryRow.evaluate((element) => {
            const definition = element.querySelector("dd")
            return definition
              ? definition.getBoundingClientRect().width /
                  element.getBoundingClientRect().width
              : 0
          })
        ).toBeGreaterThan(0.8)
      }
    }
  })

  test("keeps core controls large enough for touch", async ({ page }) => {
    await page.goto("/modules/topic-1-overview/3")

    const undersizedControls = await page
      .locator("button:visible, select:visible, a.inline-flex:visible")
      .evaluateAll((elements) =>
        elements
          .map((element) => {
            const rect = element.getBoundingClientRect()
            return {
              label:
                element.getAttribute("aria-label") ??
                element.textContent?.trim() ??
                element.tagName,
              width: rect.width,
              height: rect.height,
            }
          })
          .filter(({ width, height }) => width < 24 || height < 24)
      )

    expect(undersizedControls).toEqual([])
  })

  test("respects reduced-motion preferences", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/quiz")

    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)
      )
      .toBe("auto")

    await page.evaluate(() => {
      const calls: ScrollToOptions[] = []
      Object.defineProperty(window, "__scrollCalls", {
        configurable: true,
        value: calls,
      })
      window.scrollTo = ((options: ScrollToOptions) => {
        calls.push(options)
      }) as typeof window.scrollTo
    })
    await page.getByRole("button", { name: "Restart whole quiz" }).click()
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              window as typeof window & {
                __scrollCalls?: ScrollToOptions[]
              }
            ).__scrollCalls?.at(-1)?.behavior
        )
      )
      .toBe("auto")
  })

  test("resources loads without hydration or console errors", async ({ page }) => {
    const errors: string[] = []
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text())
    })
    page.on("pageerror", (error) => errors.push(error.message))

    await page.goto("/resources/")
    await expect(page.getByRole("navigation", { name: "On this page" })).toBeVisible()
    await expect(page.getByRole("link", { name: /^Downloads/ })).toBeVisible()

    expect(errors).toEqual([])
  })
})
