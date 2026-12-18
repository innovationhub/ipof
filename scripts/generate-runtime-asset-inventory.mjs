import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

import { loadRuntimeAssetPolicy } from "./lib/runtime-assets.mjs"

const root = process.cwd()
const checkOnly = process.argv.includes("--check")
const outputPath = path.join(root, "data/generated/runtime-asset-inventory.md")
const course = JSON.parse(
  fs.readFileSync(path.join(root, "src/content/generated/course-content.json"), "utf8")
)
const policy = loadRuntimeAssetPolicy(root)

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex")
}

function collectStrings(value, result = []) {
  if (typeof value === "string") result.push(value)
  else if (Array.isArray(value)) value.forEach((entry) => collectStrings(entry, result))
  else if (value && typeof value === "object") {
    Object.values(value).forEach((entry) => collectStrings(entry, result))
  }
  return result
}

function escapeCell(value) {
  return String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ")
}

function formatSize(sizeBytes) {
  return `${Math.ceil(sizeBytes / 1024)} KB`
}

const strings = collectStrings(course)
const serialized = JSON.stringify(course)
if (/xerte|safelinks\.protection\.outlook|youtubeFwatch/i.test(serialized)) {
  throw new Error("Retired or malformed runtime reference remains in generated course")
}

for (const html of strings.filter((value) => /<a\b/i.test(value))) {
  for (const anchor of html.matchAll(/<a\b([^>]*)>/gi)) {
    const href = anchor[1].match(/\bhref="([^"]+)"/i)?.[1]
    if (!href?.startsWith("http")) continue
    if (
      !/\btarget="_blank"/i.test(anchor[1]) ||
      !/\brel="noopener noreferrer"/i.test(anchor[1])
    ) {
      throw new Error(`Unsafe external anchor behaviour: ${href}`)
    }
  }
}

const referencedCourseAssets = new Set(
  [...serialized.matchAll(/\/course-assets\/[^"\\]+/g)].map((match) => match[0])
)
for (const relativePath of ["src/components", "src/lib"]) {
  const sourceRoot = path.join(root, relativePath)
  for (const filePath of fs.readdirSync(sourceRoot, { recursive: true })) {
    if (!/\.(?:ts|tsx)$/.test(filePath)) continue
    if (/\.test\.(?:ts|tsx)$/.test(filePath)) continue
    const source = fs.readFileSync(path.join(sourceRoot, filePath), "utf8")
    for (const match of source.matchAll(/\/course-assets\/[^"')\\]+/g)) {
      referencedCourseAssets.add(match[0])
    }
  }
}
const courseAssetDir = path.join(root, "public/course-assets")
const localCourseAssets = fs
  .readdirSync(courseAssetDir)
  .sort()
  .map((fileName) => {
    const url = `/course-assets/${fileName}`
    if (!referencedCourseAssets.has(url)) {
      throw new Error(`Orphaned local course asset: ${url}`)
    }
    const filePath = path.join(courseAssetDir, fileName)
    return {
      url,
      sizeBytes: fs.statSync(filePath).size,
      sha256: sha256(filePath),
    }
  })

if (localCourseAssets.length !== referencedCourseAssets.size) {
  throw new Error("A generated local course asset is missing from public/")
}

const downloads = policy.downloads.map((download) => {
  const filePath = path.join(root, "public", download.url)
  if (!fs.existsSync(filePath)) throw new Error(`Local download missing: ${download.url}`)
  if (fs.statSync(filePath).size !== download.sizeBytes) {
    throw new Error(`Local download size drift: ${download.url}`)
  }
  if (sha256(filePath) !== download.sha256) {
    throw new Error(`Local download checksum drift: ${download.url}`)
  }
  if (!download.accessibleSummaryHtml) {
    throw new Error(`Accessible download summary missing: ${download.url}`)
  }
  if (!serialized.includes(download.url)) {
    throw new Error(`Local download is not mapped into the course: ${download.url}`)
  }
  return download
})

const resources = course.modules.flatMap((courseModule) => courseModule.resources)
for (const resource of resources) {
  if (/^(?:https?:\/\/|www\.)/i.test(resource.title)) {
    throw new Error(`Raw URL resource title remains: ${resource.title}`)
  }
}

const externalLinks = [
  ...new Map(policy.externalLinks.map((link) => [link.url, link])).values(),
].sort((left, right) => left.title.localeCompare(right.title))
for (const link of externalLinks) {
  if (!strings.some((value) => value.includes(link.url))) {
    throw new Error(`Governed external destination is unused: ${link.url}`)
  }
}

const lines = [
  "# Runtime asset and link inventory",
  "",
  "This generated register covers deployable course images, downloads and external destinations.",
  "",
  "## Summary",
  "",
  `- ${localCourseAssets.length} locally hosted course images`,
  `- ${downloads.length} locally hosted PDF downloads with HTML equivalents`,
  `- ${externalLinks.length} distinct governed external destinations`,
  `- ${policy.removedAssets.length} obsolete player-control images excluded`,
  "- 0 retired-host, SafeLinks or malformed destinations in generated course output",
  "",
  "## Local course images",
  "",
  "| Path | Size | SHA-256 |",
  "| --- | ---: | --- |",
  ...localCourseAssets.map(
    (asset) =>
      `| ${escapeCell(asset.url)} | ${formatSize(asset.sizeBytes)} | \`${asset.sha256}\` |`
  ),
  "",
  "## Local downloads",
  "",
  "| Title | Path | Format / size | Review status | Accessible HTML | SHA-256 |",
  "| --- | --- | --- | --- | --- | --- |",
  ...downloads.map(
    (download) =>
      `| ${escapeCell(download.title)} | ${escapeCell(download.url)} | ${download.format} / ${formatSize(download.sizeBytes)} | ${escapeCell(download.reviewStatus)} | Yes | \`${download.sha256}\` |`
  ),
  "",
  "## External destination review",
  "",
  "| Title | Destination | Review status | Evidence |",
  "| --- | --- | --- | --- |",
  ...externalLinks.map(
    (link) =>
      `| ${escapeCell(link.title)} | ${escapeCell(link.url)} | ${escapeCell(link.reviewStatus)} | ${escapeCell(link.evidence)} |`
  ),
  "",
  "Technical reachability and destination corrections do not replace content-owner approval.",
]
const output = `${lines.join("\n")}\n`

if (checkOnly) {
  const current = fs.readFileSync(outputPath, "utf8")
  if (current !== output) throw new Error("Runtime asset inventory is out of date")
  console.log(
    `Runtime inventory is current: ${localCourseAssets.length} images, ${downloads.length} downloads, ${externalLinks.length} external links`
  )
} else {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, output)
  console.log(`Wrote ${outputPath}`)
}
