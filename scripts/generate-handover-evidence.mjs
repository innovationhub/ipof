import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const checkOnly = process.argv.includes("--check")
const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"))
const sbom = JSON.parse(readFileSync(0, "utf8"))
// The lockfile identifies the release. pnpm adds these values per invocation.
delete sbom.serialNumber
delete sbom.metadata.timestamp

const rootRef = sbom.metadata.component["bom-ref"]
const directRefs = new Set(sbom.dependencies.find(({ ref }) => ref === rootRef)?.dependsOn)
const directComponents = new Map(sbom.components
  .filter((component) => directRefs.has(component["bom-ref"]))
  .map((component) => [[component.group, component.name].filter(Boolean).join("/"), component]))

const directDependencies = [
  ...Object.entries(packageJson.dependencies ?? {}).map(([name, range]) => ({
    name, range, purpose: "application",
  })),
  ...Object.entries(packageJson.devDependencies ?? {}).map(([name, range]) => ({
    name, range, purpose: "build and quality tooling",
  })),
].sort((left, right) => left.name.localeCompare(right.name))

const markdown = `# Dependency inventory

Generated from \`package.json\` and \`pnpm-lock.yaml\`. IPOF production is
packaged with SST and OpenNext. The BHFT stakeholder release uses the same
application dependencies in a Next.js static export.

- ${directDependencies.length} direct dependencies
- ${sbom.components.length} locked direct and transitive packages
- Full inventory: \`build/handover/sbom.cdx.json\`

| Package | Declared | Locked | Purpose |
| --- | --- | --- | --- |
${directDependencies.map(({ name, range, purpose }) => {
  const locked = directComponents.get(name)
  if (!locked) throw new Error(`Missing direct dependency ${name} in the pnpm SBOM`)
  return `| \`${name}\` | \`${range}\` | \`${locked.version}\` | ${purpose} |`
}).join("\n")}
`

const sbomJson = `${JSON.stringify(sbom, null, 2)}\n`

const outputs = [
  ["build/handover/dependency-inventory.md", markdown],
  ["build/handover/sbom.cdx.json", sbomJson],
]

let hasDifference = false
for (const [relativePath, content] of outputs) {
  const path = resolve(root, relativePath)
  if (checkOnly) {
    let existing = ""
    try {
      existing = readFileSync(path, "utf8")
    } catch {
      // Report the same actionable drift message for absent and changed outputs.
    }
    if (existing !== content) {
      console.error(`${relativePath} is out of date`)
      hasDifference = true
    }
  } else {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
    console.log(`Generated ${relativePath}`)
  }
}

if (hasDifference) {
  console.error("Run pnpm handover:generate to refresh the local dependency evidence.")
  process.exit(1)
}

if (checkOnly) {
  console.log(
    `Verified handover dependency evidence: ${directDependencies.length} direct, ${sbom.components.length} locked packages`
  )
}
