import { afterEach, describe, expect, it, vi } from "vitest"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe("toolkit base path", () => {
  it("leaves root deployment paths unchanged", async () => {
    vi.stubEnv("NEXT_PUBLIC_IPOF_BASE_PATH", "")
    const { prefixToolkitHtml, withToolkitBasePath } = await import("./base-path")

    expect(withToolkitBasePath("/media/video.mp4")).toBe("/media/video.mp4")
    expect(prefixToolkitHtml('<img src="/course-assets/topic.png">')).toBe(
      '<img src="/course-assets/topic.png">'
    )
  })

  it("prefixes local assets and HTML references once", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_IPOF_BASE_PATH",
      "/mental-health-forum-moderator-toolkit/"
    )
    const { prefixToolkitHtml, withToolkitBasePath } = await import("./base-path")

    expect(withToolkitBasePath("/media/video.mp4")).toBe(
      "/mental-health-forum-moderator-toolkit/media/video.mp4"
    )
    expect(
      withToolkitBasePath(
        "/mental-health-forum-moderator-toolkit/media/video.mp4"
      )
    ).toBe("/mental-health-forum-moderator-toolkit/media/video.mp4")
    expect(
      prefixToolkitHtml(
        '<a href="/accessibility">Help</a><img src="/course-assets/topic.png">'
      )
    ).toBe(
      '<a href="/mental-health-forum-moderator-toolkit/accessibility">Help</a><img src="/mental-health-forum-moderator-toolkit/course-assets/topic.png">'
    )
  })

  it("does not modify external, protocol-relative or fragment references", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_IPOF_BASE_PATH",
      "/mental-health-forum-moderator-toolkit"
    )
    const { withToolkitBasePath } = await import("./base-path")

    expect(withToolkitBasePath("https://www.nhs.uk/")).toBe(
      "https://www.nhs.uk/"
    )
    expect(withToolkitBasePath("//cdn.example/image.png")).toBe(
      "//cdn.example/image.png"
    )
    expect(withToolkitBasePath("#content")).toBe("#content")
  })
})
