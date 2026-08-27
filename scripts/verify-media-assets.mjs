import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "data/media-manifest.json"), "utf8")
)
const course = JSON.parse(
  fs.readFileSync(path.join(root, "src/content/generated/course-content.json"), "utf8")
)
const publicRoot = path.join(root, "public")

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex")
}

function boxes(buffer, start = 0, end = buffer.length) {
  const result = []
  for (let position = start; position + 8 <= end; ) {
    let size = buffer.readUInt32BE(position)
    let headerSize = 8
    if (size === 1) {
      size = Number(buffer.readBigUInt64BE(position + 8))
      headerSize = 16
    } else if (size === 0) {
      size = end - position
    }
    if (size < headerSize || position + size > end) break
    result.push({
      type: buffer.toString("ascii", position + 4, position + 8),
      start: position + headerSize,
      end: position + size,
    })
    position += size
  }
  return result
}

function mediaDuration(filePath) {
  const buffer = fs.readFileSync(filePath)
  const movie = boxes(buffer).find((box) => box.type === "moov")
  if (!movie) throw new Error(`MP4 movie metadata not found: ${filePath}`)
  const header = boxes(buffer, movie.start, movie.end).find((box) => box.type === "mvhd")
  if (!header) throw new Error(`MP4 duration metadata not found: ${filePath}`)
  const version = buffer[header.start]
  const offset = header.start + (version === 1 ? 20 : 12)
  const timescale = buffer.readUInt32BE(offset)
  const duration =
    version === 1
      ? Number(buffer.readBigUInt64BE(offset + 4))
      : buffer.readUInt32BE(offset + 4)
  return duration / timescale
}

function publicFile(publicPath) {
  const filePath = path.resolve(publicRoot, `.${publicPath}`)
  if (!filePath.startsWith(`${publicRoot}${path.sep}`)) {
    throw new Error(`Media path escapes the public directory: ${publicPath}`)
  }
  return filePath
}

if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.assets)) {
  throw new Error("Unsupported media manifest schema")
}

const ids = new Set()
const canonicalStepIds = new Set()
const consolidatedStepIds = new Set()
const launcherStepIds = new Set()
const courseSteps = course.modules.flatMap((courseModule) => courseModule.steps)
for (const asset of manifest.assets) {
  if (ids.has(asset.id)) throw new Error(`Duplicate media asset ID: ${asset.id}`)
  ids.add(asset.id)
  if (
    canonicalStepIds.has(asset.canonicalStepId) ||
    consolidatedStepIds.has(asset.canonicalStepId) ||
    launcherStepIds.has(asset.canonicalStepId)
  ) {
    throw new Error(`Duplicate canonical media step: ${asset.canonicalStepId}`)
  }
  canonicalStepIds.add(asset.canonicalStepId)
  if (asset.launcherStepId) {
    if (
      canonicalStepIds.has(asset.launcherStepId) ||
      consolidatedStepIds.has(asset.launcherStepId) ||
      launcherStepIds.has(asset.launcherStepId)
    ) {
      throw new Error(`Media launcher step is mapped more than once: ${asset.launcherStepId}`)
    }
    launcherStepIds.add(asset.launcherStepId)
  }
  for (const stepId of asset.consolidatedStepIds) {
    if (
      canonicalStepIds.has(stepId) ||
      consolidatedStepIds.has(stepId) ||
      launcherStepIds.has(stepId)
    ) {
      throw new Error(`Media step is mapped more than once: ${stepId}`)
    }
    consolidatedStepIds.add(stepId)
  }
  if (!["video", "audio"].includes(asset.format)) {
    throw new Error(`Unsupported media format: ${asset.id}`)
  }
  if (!asset.src.startsWith("/media/") || !asset.captions.startsWith("/media/")) {
    throw new Error(`Media asset ${asset.id} is not local`)
  }
  if (asset.externalUrl && !URL.canParse(asset.externalUrl)) {
    throw new Error(`Media asset ${asset.id} has an invalid external URL`)
  }
  if (asset.embedUrl && !URL.canParse(asset.embedUrl)) {
    throw new Error(`Media asset ${asset.id} has an invalid embed URL`)
  }
  if (asset.approvalStatus !== "technical-selection-pending-content-owner") {
    throw new Error(`Media asset ${asset.id} has an unrecognised approval status`)
  }
  if (asset.captionReviewStatus !== "draft-timing-pending-human-review") {
    throw new Error(`Media asset ${asset.id} has an unrecognised caption review status`)
  }

  const mediaPath = publicFile(asset.src)
  const captionsPath = publicFile(asset.captions)
  if (!fs.existsSync(mediaPath)) throw new Error(`Media file missing: ${asset.src}`)
  if (!fs.existsSync(captionsPath)) throw new Error(`Caption file missing: ${asset.captions}`)
  if (sha256(mediaPath) !== asset.sha256) throw new Error(`Media checksum drift: ${asset.id}`)
  if (Math.abs(mediaDuration(mediaPath) - asset.durationSeconds) > 0.05) {
    throw new Error(`Media duration drift: ${asset.id}`)
  }

  const captions = fs.readFileSync(captionsPath, "utf8")
  if (!captions.startsWith("WEBVTT\n") || !captions.includes(" --> ")) {
    throw new Error(`Invalid WebVTT captions: ${asset.id}`)
  }

  const step = courseSteps.find((candidate) => candidate.id === asset.canonicalStepId)
  if (
    step?.kind !== "media" ||
    step.mediaUrl !== asset.src ||
    step.externalMediaUrl !== asset.externalUrl ||
    step.embedMediaUrl !== asset.embedUrl ||
    step.captionsUrl !== asset.captions ||
    step.mediaFormat !== asset.format ||
    !step.transcript
  ) {
    throw new Error(`Generated course media mapping drift: ${asset.id}`)
  }
  if (/xerte\.lancaster\.ac\.uk|Play_Video\.png/i.test(JSON.stringify(step))) {
    throw new Error(`Retired media host reference remains in generated step: ${asset.id}`)
  }
}

for (const stepId of consolidatedStepIds) {
  if (courseSteps.some((step) => step.id === stepId)) {
    throw new Error(`Consolidated media step remains in generated course: ${stepId}`)
  }
}
for (const stepId of launcherStepIds) {
  if (courseSteps.some((step) => step.id === stepId)) {
    throw new Error(`Media launcher step remains in generated course: ${stepId}`)
  }
}

const generatedMedia = courseSteps.filter((step) => step.kind === "media")
if (generatedMedia.length !== manifest.assets.length) {
  throw new Error(
    `Generated media count ${generatedMedia.length} does not match manifest ${manifest.assets.length}`
  )
}

console.log(`Verified ${manifest.assets.length} local media assets and caption tracks`)
