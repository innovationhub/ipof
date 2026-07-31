import { describe, expect, it } from "vitest"

import { glossaryHref, safeModuleReturnPath } from "@/lib/navigation"

describe("toolkit navigation", () => {
  it("preserves an exact module step as a glossary return path", () => {
    const path = "/modules/topic-4-mental-health-on-online-forums?step=14"

    expect(glossaryHref(path)).toBe(
      "/glossary?returnTo=%2Fmodules%2Ftopic-4-mental-health-on-online-forums%3Fstep%3D14"
    )
    expect(safeModuleReturnPath(path)).toBe(path)
  })

  it.each([
    "https://example.com/modules/topic-1-overview?step=2",
    "//example.com/modules/topic-1-overview",
    "/resources",
    "/modules/not-a-real-topic?step=1",
    "/modules/topic-1-overview?step=0",
    "/modules/topic-1-overview?step=999",
    "/modules/topic-1-overview?step=two",
    "/modules/topic-1-overview?step=2&next=https://example.com",
    "/modules/topic-1-overview#section",
  ])("rejects unsafe or unsupported return path %s", (path) => {
    expect(safeModuleReturnPath(path)).toBeUndefined()
  })
})
