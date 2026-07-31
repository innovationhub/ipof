import fs from "node:fs"
import path from "node:path"
import sanitizeHtml from "sanitize-html"

const root = process.cwd()
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "data/media-manifest.json"), "utf8")
)
const course = JSON.parse(
  fs.readFileSync(path.join(root, "src/content/generated/course-content.json"), "utf8")
)

function transcriptText(html) {
  return sanitizeHtml(
    html
      .replace(/<\/p>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n"),
    { allowedTags: [], allowedAttributes: {} }
  )
    .replaceAll("&nbsp;", " ")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
}

function cueChunks(text) {
  const chunks = []
  for (const paragraph of text.split("\n")) {
    const sentences = paragraph.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [paragraph]
    for (const sentence of sentences) {
      const words = sentence.trim().split(/\s+/)
      for (let index = 0; index < words.length; index += 14) {
        chunks.push(words.slice(index, index + 14).join(" "))
      }
    }
  }
  return chunks.filter(Boolean)
}

function timestamp(seconds) {
  const milliseconds = Math.max(0, Math.round(seconds * 1000))
  const hours = Math.floor(milliseconds / 3_600_000)
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000)
  const secs = Math.floor((milliseconds % 60_000) / 1000)
  const millis = milliseconds % 1000
  return [hours, minutes, secs]
    .map((value) => String(value).padStart(2, "0"))
    .join(":")
    .concat(`.${String(millis).padStart(3, "0")}`)
}

function createVtt(text, durationSeconds) {
  const chunks = cueChunks(text)
  if (!chunks.length) throw new Error("Cannot create captions from an empty transcript")
  const weights = chunks.map((chunk) => Math.max(chunk.split(/\s+/).length, 1))
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  const padding = Math.min(0.25, durationSeconds / 20)
  const usableDuration = durationSeconds - padding * 2
  let cursor = padding
  const cues = chunks.map((chunk, index) => {
    const end =
      index === chunks.length - 1
        ? durationSeconds - padding
        : cursor + (usableDuration * weights[index]) / totalWeight
    const cue = `${index + 1}\n${timestamp(cursor)} --> ${timestamp(end)}\n${chunk}`
    cursor = end
    return cue
  })
  return `WEBVTT\n\nNOTE Draft timings generated from the approved transcript; human timing and accuracy review is pending.\n\n${cues.join("\n\n")}\n`
}

const steps = course.modules.flatMap((courseModule) => courseModule.steps)
for (const asset of manifest.assets) {
  const step = steps.find((candidate) => candidate.id === asset.canonicalStepId)
  if (!step?.transcript) {
    throw new Error(`Caption transcript not found for ${asset.canonicalStepId}`)
  }
  const outputPath = path.join(root, "public", asset.captions)
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, createVtt(transcriptText(step.transcript), asset.durationSeconds))
  console.log(`Wrote ${outputPath}`)
}
