// @vitest-environment node

import { describe, expect, it } from "vitest"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { sha256, verifyContentBaseline } from "./content-baseline.mjs"

describe("content baseline", () => {
  it("stops regeneration when the pinned XML checksum drifts", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "content-baseline-"))
    const sourceDir = path.join(root, "data/source")
    fs.mkdirSync(sourceDir, { recursive: true })
    const xmlPath = path.join(sourceDir, "xerte-2880.xml")
    fs.writeFileSync(xmlPath, "<learningObject />")
    fs.writeFileSync(
      path.join(sourceDir, "xerte-2880-baseline.json"),
      JSON.stringify({
        schemaVersion: 1,
        templateId: "2880",
        referenceOnly: true,
        runtimeDependency: false,
        xmlPath: "data/source/xerte-2880.xml",
        sha256: sha256(xmlPath),
      })
    )

    expect(verifyContentBaseline(root).templateId).toBe("2880")
    fs.writeFileSync(xmlPath, "<learningObject changed=\"true\" />")
    expect(() => verifyContentBaseline(root)).toThrow("checksum mismatch")

    fs.rmSync(root, { recursive: true, force: true })
  })
})
