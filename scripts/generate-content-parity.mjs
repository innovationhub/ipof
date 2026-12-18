import fs from "node:fs"
import path from "node:path"

import { verifyContentBaseline } from "./lib/content-baseline.mjs"

const root = process.cwd()
const outputPath = path.join(root, "data/generated/content-parity-checklist.md")

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"))
}

function escapeCell(value) {
  return String(value ?? "")
    .replaceAll("|", "\\|")
    .replace(/\s+/g, " ")
    .trim()
}

function parseSiteMap(markdown) {
  const entries = []
  const pattern = /^#### (\d+)\. (.+)\n([\s\S]*?)(?=^#### \d+\.|^## Menu Targets)/gm

  for (const match of markdown.matchAll(pattern)) {
    const body = match[3]
    const readField = (label) => {
      const field = body.match(new RegExp(`^- ${label}: (.+)$`, "m"))
      return field?.[1]?.replaceAll("`", "").trim() ?? ""
    }
    entries.push({
      number: Number(match[1]),
      title: match[2].trim(),
      type: readField("Xerte type"),
      linkId: readField("Link ID"),
      visibility: readField("Visibility"),
      functionality: readField("Functionality to preserve"),
    })
  }

  return entries
}

function validateOverrides(overrides, siteMapIds) {
  if (overrides.schemaVersion !== 1 || !Array.isArray(overrides.overrides)) {
    throw new Error("Unsupported content parity override schema")
  }
  const allowedOutcomes = new Set(["migrated", "consolidated", "replaced", "excluded"])
  const seen = new Set()

  for (const override of overrides.overrides) {
    if (!siteMapIds.has(override.linkId)) {
      throw new Error(`Parity override references unknown Link ID: ${override.linkId}`)
    }
    if (seen.has(override.linkId)) {
      throw new Error(`Duplicate parity override: ${override.linkId}`)
    }
    seen.add(override.linkId)
    if (!allowedOutcomes.has(override.outcome)) {
      throw new Error(`Invalid parity outcome for ${override.linkId}: ${override.outcome}`)
    }
    if (!override.destination || !override.rationale || !override.evidence?.length) {
      throw new Error(`Parity override ${override.linkId} requires destination, rationale and evidence`)
    }
    if (override.outcome === "consolidated") {
      const requiredEvidence = [
        "learningPoints",
        "prompts",
        "feedback",
        "media",
        "references",
        "downloads",
      ]
      for (const category of requiredEvidence) {
        if (!Array.isArray(override.retainedContent?.[category])) {
          throw new Error(
            `Consolidated parity override ${override.linkId} must record retained ${category}`
          )
        }
      }
    }
  }

  return new Map(overrides.overrides.map((override) => [override.linkId, override]))
}

export function buildParityChecklist() {
  const baseline = verifyContentBaseline(root)
  const sourceMap = fs.readFileSync(path.join(root, baseline.siteMapPath), "utf8")
  const siteMapEntries = parseSiteMap(sourceMap)
  if (siteMapEntries.length !== 124) {
    throw new Error(`Expected 124 site-map entries, found ${siteMapEntries.length}`)
  }

  const ids = siteMapEntries.map((entry) => entry.linkId)
  if (ids.some((id) => !id)) throw new Error("Every site-map entry must have a Link ID")
  if (new Set(ids).size !== ids.length) throw new Error("Site-map Link IDs must be unique")

  const xml = fs.readFileSync(path.join(root, baseline.xmlPath), "utf8")
  for (const id of ids) {
    if (!xml.includes(`linkID="${id}"`)) {
      throw new Error(`Site-map Link ID is absent from the pinned XML: ${id}`)
    }
  }

  const course = readJson("src/content/generated/course-content.json")
  if (course.source.baselineSha256 !== baseline.sha256) {
    throw new Error("Generated course does not identify the pinned XML baseline")
  }

  const generatedSteps = new Map()
  for (const courseModule of course.modules) {
    for (const step of courseModule.steps) {
      if (generatedSteps.has(step.id)) throw new Error(`Duplicate generated step ID: ${step.id}`)
      generatedSteps.set(step.id, { courseModule, step })
    }
  }
  const generatedQuizSteps = new Map()
  for (const step of course.finalQuiz?.steps ?? []) {
    if (generatedSteps.has(step.id) || generatedQuizSteps.has(step.id)) {
      throw new Error(`Duplicate generated step ID: ${step.id}`)
    }
    generatedQuizSteps.set(step.id, step)
  }

  const overrideMap = validateOverrides(
    readJson("data/content-parity-overrides.json"),
    new Set(ids)
  )
  const rows = siteMapEntries.map((entry) => {
    const override = overrideMap.get(entry.linkId)
    const generated = generatedSteps.get(entry.linkId)
    if (override) return { ...entry, ...override }
    if (generatedQuizSteps.has(entry.linkId)) {
      return {
        ...entry,
        outcome: "migrated",
        destination: "/quiz",
        rationale: "Preserved in the standalone final quiz route, outside the final self-reflection section.",
        evidence: ["src/content/generated/course-content.json", "src/components/final-quiz.tsx"],
      }
    }
    if (!generated) {
      throw new Error(`No generated step or parity override for ${entry.linkId}`)
    }
    return {
      ...entry,
      outcome: "migrated",
      destination: `/modules/${generated.courseModule.slug}?step=${generated.step.order}`,
      rationale: `Preserved as a ${generated.step.kind} step from the pinned XML.`,
      evidence: ["src/content/generated/course-content.json"],
    }
  })

  const counts = rows.reduce((result, row) => {
    result[row.outcome] = (result[row.outcome] ?? 0) + 1
    return result
  }, {})
  const parityRows = rows
    .map(
      (row) =>
        `| ${row.number} | ${escapeCell(row.linkId)} | ${escapeCell(row.title)} | ${escapeCell(
          row.type
        )} | ${escapeCell(row.visibility)} | ${escapeCell(
          row.functionality
        )} | ${row.outcome} | ${escapeCell(row.destination)} | ${escapeCell(
          row.rationale
        )} | ${escapeCell(row.evidence.join("; "))} |`
    )
    .join("\n")

  return `# Xerte Content Parity Checklist

Generated from the pinned template 2880 XML and the 124-component source site map. Do not edit this file by hand; run \`npm run content:generate\`.

An outcome records the content disposition, not final functional acceptance.

## Approved baseline

- Template: \`${baseline.templateId}\`
- Availability assumption: reference-only and may be withdrawn
- XML: \`${baseline.xmlPath}\`
- SHA-256: \`${baseline.sha256}\`

## Outcome summary

- Total source components: ${rows.length}
- Migrated: ${counts.migrated ?? 0}
- Consolidated: ${counts.consolidated ?? 0}
- Replaced: ${counts.replaced ?? 0}
- Excluded: ${counts.excluded ?? 0}

All 124 unique site-map Link IDs exist in the pinned XML. Each is either mapped to a generated route or covered by an explicit override in \`data/content-parity-overrides.json\`. Consolidated entries are only valid when that override records retained learning points, prompts, feedback, media, references and downloads.

## Component register

| # | Link ID | Source title | Type | Visibility | Functionality to preserve | Outcome | Rebuild destination | Rationale | Evidence |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${parityRows}
`
}

const output = buildParityChecklist()
if (process.argv.includes("--check")) {
  if (!fs.existsSync(outputPath) || fs.readFileSync(outputPath, "utf8") !== output) {
    throw new Error("Content parity checklist is stale; run npm run content:generate")
  }
  console.log("Content parity checklist is current: 124 mapped components")
} else {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, output)
  console.log(`Wrote ${outputPath}`)
}
