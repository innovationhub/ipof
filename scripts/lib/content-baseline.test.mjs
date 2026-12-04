import assert from "node:assert/strict"
import { describe, it } from "node:test"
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

    assert.equal(verifyContentBaseline(root).templateId, "2880")
    fs.writeFileSync(xmlPath, "<learningObject changed=\"true\" />")
    assert.throws(() => verifyContentBaseline(root), /checksum mismatch/)

    fs.rmSync(root, { recursive: true, force: true })
  })
})
