import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { createToolkitPaths } from "@/lib/base-path"

describe("toolkit base path", () => {
  it("preserves root deployment paths", () => {
    const { prefixToolkitHtml, withToolkitBasePath } = createToolkitPaths("")

    assert.equal(withToolkitBasePath("/media/video.mp4"), "/media/video.mp4")
    assert.equal(prefixToolkitHtml('<img src="/course-assets/topic.png">'), '<img src="/course-assets/topic.png">')
  })

  it("prefixes local assets and HTML references once", () => {
    const { prefixToolkitHtml, withToolkitBasePath } = createToolkitPaths("/toolkit/")

    assert.equal(withToolkitBasePath("/media/video.mp4"), "/toolkit/media/video.mp4")
    assert.equal(withToolkitBasePath("/toolkit/media/video.mp4"), "/toolkit/media/video.mp4")
    assert.equal(withToolkitBasePath("/toolkit"), "/toolkit")
    assert.equal(
      prefixToolkitHtml('<a href="/accessibility">Help</a><img src="/course-assets/topic.png">'),
      '<a href="/toolkit/accessibility">Help</a><img src="/toolkit/course-assets/topic.png">'
    )
  })

  it("preserves external, protocol-relative and fragment references", () => {
    const { withToolkitBasePath } = createToolkitPaths("/toolkit")

    assert.equal(withToolkitBasePath("https://www.nhs.uk/"), "https://www.nhs.uk/")
    assert.equal(withToolkitBasePath("//cdn.example/image.png"), "//cdn.example/image.png")
    assert.equal(withToolkitBasePath("#content"), "#content")
  })
})
