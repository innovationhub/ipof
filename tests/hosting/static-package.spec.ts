import { expect, test, type Frame, type Page } from "@playwright/test"

const basePath = "/mental-health-forum-moderator-toolkit"
const progressKey = "ipof:moderator-toolkit:v1"

async function toolkitFrame(page: Page): Promise<Frame> {
  const frame = page.frame({ url: new RegExp(`${basePath}/?$`) })
  expect(frame).not.toBeNull()
  return frame as Frame
}

test.describe("BHFT static package", () => {
  test("isolates the toolkit from representative host styles and controls", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text())
    })
    const toolkitResponse = page.waitForResponse(
      (response) => response.url().endsWith(`${basePath}/`)
    )
    await page.goto("/bhft-host/")
    const contentSecurityPolicy = (await toolkitResponse).headers()[
      "content-security-policy"
    ]

    const header = page.getByTestId("host-header")
    const footer = page.getByTestId("host-footer")
    const hostButton = page.getByTestId("host-button")
    const before = await hostButton.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        background: style.backgroundColor,
        border: style.borderTopWidth,
        font: style.fontFamily,
      }
    })

    const frame = await toolkitFrame(page)
    await expect(
      frame.getByRole("heading", {
        name: "Mental Health Forum Moderator Training",
      })
    ).toBeVisible()
    await expect(frame.locator("#ipof-toolkit")).toHaveCount(1)
    await expect(page.getByTestId("toolkit-frame")).toHaveAttribute(
      "sandbox",
      "allow-downloads allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
    )

    expect(
      await hostButton.evaluate((element) => {
        const style = getComputedStyle(element)
        return {
          background: style.backgroundColor,
          border: style.borderTopWidth,
          font: style.fontFamily,
        }
      })
    ).toEqual(before)
    await expect(header).toHaveCSS("background-color", "rgb(122, 27, 103)")
    await expect(footer).toHaveCSS("background-color", "rgb(122, 27, 103)")
    await expect(page.getByRole("navigation", { name: "Host navigation" })).toBeVisible()
    expect(contentSecurityPolicy).toContain("script-src 'self' 'sha256-")
    expect(contentSecurityPolicy).toContain(
      "frame-ancestors 'self' https://*.berkshirehealthcare.nhs.uk"
    )
    expect(contentSecurityPolicy).toContain("connect-src 'self'")
    expect(contentSecurityPolicy).toContain(
      "frame-src 'self' https://estream.lancaster.ac.uk"
    )
    expect(contentSecurityPolicy).not.toContain("googletagmanager")
    expect(contentSecurityPolicy).not.toContain("google-analytics")
    expect(contentSecurityPolicy).not.toContain("script-src 'self' 'unsafe-inline'")
    expect(consoleErrors).toEqual([])
  })

  test("navigates, loads local assets and persists progress below the base path", async ({
    page,
  }) => {
    const failedResponses: string[] = []
    page.on("response", (response) => {
      if (
        response.url().includes(basePath) &&
        response.status() >= 400
      ) {
        failedResponses.push(`${response.status()} ${response.url()}`)
      }
    })
    await page.goto("/bhft-host/")
    const frame = await toolkitFrame(page)

    await frame.getByRole("link", { name: /Topic 1: Overview/ }).first().click()
    await expect
      .poll(() => frame.url())
      .toContain(`${basePath}/modules/topic-1-overview/`)

    await frame.getByRole("button", { name: "Next", exact: true }).click()
    await expect.poll(() => frame.url()).toContain("step=2")
    expect(
      await frame.evaluate((key) => window.localStorage.getItem(key), progressKey)
    ).toContain("topic-1-overview")

    await frame.goto(`${page.url().split("/bhft-host/")[0]}${basePath}/resources/`)
    const download = frame
      .locator("#downloads")
      .getByRole("link", { name: "Download" })
      .first()
    await expect(download).toHaveAttribute(
      "href",
      `${basePath}/downloads/five-ways-to-wellbeing.pdf`
    )

    await frame.goto(
      `${page.url().split("/bhft-host/")[0]}${basePath}/modules/topic-1-overview/?step=3`
    )
    await expect(frame.locator("video source")).toHaveAttribute(
      "src",
      `${basePath}/media/videos/overview.mp4`
    )
    await expect(frame.locator("video track")).toHaveAttribute(
      "src",
      `${basePath}/media/captions/overview.en.vtt`
    )

    await frame.goto(
      `${page.url().split("/bhft-host/")[0]}${basePath}/modules/topic-4-mental-health-on-online-forums/?step=3`
    )
    const accessibleVersion = frame.getByRole("link", {
      name: "Five Ways to Wellbeing accessible version",
    })
    await expect(accessibleVersion).toHaveAttribute(
      "href",
      "#resource-PG1722412595115"
    )
    await accessibleVersion.click()
    await expect.poll(() => frame.url()).toContain(
      `${basePath}/modules/topic-4-mental-health-on-online-forums/?step=3#resource-PG1722412595115`
    )
    await expect(frame.getByText("PDF · 367 KB")).toBeVisible()
    expect(failedResponses).toEqual([])
  })

  test("keeps learning available when an external destination is blocked", async ({
    context,
    page,
  }) => {
    let externalRequests = 0
    await page.route("https://www.nhs.uk/**", (route) => route.abort())
    context.on("request", (request) => {
      if (request.url().startsWith("https://www.nhs.uk/")) externalRequests += 1
    })
    await page.goto("/bhft-host/")
    const frame = await toolkitFrame(page)
    await frame.goto(
      `${page.url().split("/bhft-host/")[0]}${basePath}/resources/`
    )

    await expect(frame.getByRole("heading", { name: "Resources", exact: true })).toBeVisible()
    const resource = frame
      .getByRole("listitem")
      .filter({ hasText: "NHS mental health treatments" })
    await expect(
      resource.getByRole("heading", { name: "NHS mental health treatments" })
    ).toBeVisible()
    const popupPromise = context.waitForEvent("page")
    await resource.getByRole("link", { name: "Open" }).click()
    const popup = await popupPromise
    await popup.waitForLoadState().catch(() => undefined)
    await expect(
      frame
        .getByRole("link", {
          name: /Topic 4: Mental Health on Online Forums/,
        })
        .first()
    ).toBeVisible()
    expect(externalRequests).toBeGreaterThan(0)
    await expect(frame.getByRole("heading", { name: "Resources", exact: true })).toBeVisible()
    await popup.close()
  })
})
