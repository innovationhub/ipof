import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"))
}

function assertString(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${label} must be a non-empty string`)
  }
}

export function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex")
}

export function verifyContentBaseline(root) {
  const manifestPath = path.join(root, "data/source/xerte-2880-baseline.json")
  const manifest = readJson(manifestPath)

  if (manifest.schemaVersion !== 1) throw new Error("Unsupported Xerte baseline schema")
  if (manifest.templateId !== "2880") throw new Error("Xerte baseline must target template 2880")
  if (manifest.referenceOnly !== true || manifest.runtimeDependency !== false) {
    throw new Error("Xerte must be recorded as a reference-only, non-runtime dependency")
  }
  assertString(manifest.xmlPath, "Baseline xmlPath")
  assertString(manifest.sha256, "Baseline sha256")

  const xmlPath = path.join(root, manifest.xmlPath)
  const actualSha256 = sha256(xmlPath)
  if (actualSha256 !== manifest.sha256) {
    throw new Error(
      `Xerte baseline checksum mismatch: expected ${manifest.sha256}, received ${actualSha256}`
    )
  }

  return manifest
}
