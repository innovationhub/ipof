import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { glossaryHref, safeModuleReturnPath } from "@/lib/navigation"

describe("toolkit navigation", () => {
  it("preserves an exact module step as a glossary return path", () => {
    const path = "/modules/topic-4-mental-health-on-online-forums/14"

    assert.equal(glossaryHref(path), "/glossary?returnTo=%2Fmodules%2Ftopic-4-mental-health-on-online-forums%2F14")
    assert.equal(safeModuleReturnPath(path), path)
  })

  const unsafePaths = [
    "https://example.com/modules/topic-1-overview/2",
    "//example.com/modules/topic-1-overview",
    "/resources",
    "/modules/not-a-real-topic/1",
    "/modules/topic-1-overview/0",
    "/modules/topic-1-overview/999",
    "/modules/topic-1-overview/two",
    "/modules/topic-1-overview/2?next=https://example.com",
    "/modules/topic-1-overview#section",
  ]
  for (const path of unsafePaths) {
    it(`rejects unsafe or unsupported return path ${path}`, () => {
      assert.equal(safeModuleReturnPath(path), undefined)
    })
  }
})
