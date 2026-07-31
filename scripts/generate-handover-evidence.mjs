import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const checkOnly = process.argv.includes("--check")
const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"))
const packageLock = JSON.parse(readFileSync(resolve(root, "package-lock.json"), "utf8"))

const directDependencies = [
  ...Object.entries(packageJson.dependencies ?? {}).map(([name, range]) => ({
    name,
    range,
    purpose: "production build",
  })),
  ...Object.entries(packageJson.devDependencies ?? {}).map(([name, range]) => ({
    name,
    range,
    purpose: "build and quality tooling",
  })),
].sort((left, right) => left.name.localeCompare(right.name))

const installedPackages = Object.entries(packageLock.packages)
  .filter(([path]) => path.startsWith("node_modules/"))
  .map(([, value]) => value)

const licenseCounts = new Map()
for (const dependency of installedPackages) {
  const license = dependency.license ?? "Not declared in package lock"
  licenseCounts.set(license, (licenseCounts.get(license) ?? 0) + 1)
}

const markdown = `# Dependency inventory

Generated from \`package.json\` and lockfile version ${packageLock.lockfileVersion}. The
deployed toolkit is a static export: these packages execute during build or are
bundled into browser assets; no Node.js package runtime is deployed.

## Summary

- ${directDependencies.length} direct dependencies
- ${installedPackages.length} locked direct and transitive packages
- ${installedPackages.filter((dependency) => dependency.dev).length} packages marked development-only
- ${installedPackages.filter((dependency) => !dependency.dev).length} packages available to the production dependency graph
- Full machine-readable inventory: \`docs/handover/sbom.cdx.json\`

## Direct dependencies

| Package | Declared | Locked | Purpose | License |
| --- | --- | --- | --- | --- |
${directDependencies
  .map(({ name, range, purpose }) => {
    const locked = packageLock.packages[`node_modules/${name}`] ?? {}
    return `| \`${name}\` | \`${range}\` | \`${locked.version ?? "unresolved"}\` | ${purpose} | ${locked.license ?? "Not declared"} |`
  })
  .join("\n")}

## Locked-package licences

This is an inventory, not legal advice. Compound SPDX expressions are retained
as declared by each package.

| Declared licence | Packages |
| --- | ---: |
${[...licenseCounts.entries()]
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([license, count]) => `| ${license} | ${count} |`)
  .join("\n")}
`

function packageNameFromPath(path) {
  return path.split("node_modules/").at(-1)
}

function componentRef(path, dependency) {
  return `${packageNameFromPath(path)}@${dependency.version}|${path}`
}

function packageUrl(name, version) {
  const encodedName = name.startsWith("@") ? `%40${name.slice(1)}` : name
  return `pkg:npm/${encodedName}@${version}`
}

function resolveDependencyPath(fromPath, dependencyName) {
  let current = fromPath
  while (true) {
    const candidate = current
      ? `${current}/node_modules/${dependencyName}`
      : `node_modules/${dependencyName}`
    if (packageLock.packages[candidate]) return candidate

    const parentIndex = current.lastIndexOf("/node_modules/")
    if (parentIndex === -1) {
      if (current) {
        current = ""
        continue
      }
      return null
    }
    current = current.slice(0, parentIndex)
  }
}

const lockedEntries = Object.entries(packageLock.packages)
  .filter(([path]) => path.startsWith("node_modules/"))
  .sort(([left], [right]) => left.localeCompare(right))

const sbom = {
  $schema: "http://cyclonedx.org/schema/bom-1.5.schema.json",
  bomFormat: "CycloneDX",
  specVersion: "1.5",
  version: 1,
  metadata: {
    lifecycles: [{ phase: "build" }],
    tools: [
      {
        vendor: "Lancaster University ISS Innovation",
        name: "generate-handover-evidence.mjs",
      },
    ],
    component: {
      "bom-ref": `${packageJson.name}@${packageJson.version}`,
      type: "application",
      name: packageJson.name,
      version: packageJson.version,
      properties: [
        {
          name: "cdx:npm:package:private",
          value: String(packageJson.private === true),
        },
        {
          name: "cdx:npm:package:lockfileVersion",
          value: String(packageLock.lockfileVersion),
        },
      ],
    },
  },
  components: lockedEntries.map(([path, dependency]) => {
    const name = packageNameFromPath(path)
    return {
      "bom-ref": componentRef(path, dependency),
      type: "library",
      name,
      version: dependency.version,
      scope: dependency.dev
        ? "excluded"
        : dependency.optional
          ? "optional"
          : "required",
      ...(dependency.license
        ? { licenses: [{ license: { name: dependency.license } }] }
        : {}),
      purl: packageUrl(name, dependency.version),
      properties: [
        { name: "cdx:npm:package:path", value: path },
        {
          name: "cdx:npm:package:development",
          value: String(dependency.dev === true),
        },
      ],
    }
  }),
  dependencies: [
    {
      ref: `${packageJson.name}@${packageJson.version}`,
      dependsOn: directDependencies
        .map(({ name }) => resolveDependencyPath("", name))
        .filter(Boolean)
        .map((path) => componentRef(path, packageLock.packages[path]))
        .sort(),
    },
    ...lockedEntries.map(([path, dependency]) => {
      const dependencyNames = new Set([
        ...Object.keys(dependency.dependencies ?? {}),
        ...Object.keys(dependency.optionalDependencies ?? {}),
        ...Object.keys(dependency.peerDependencies ?? {}),
      ])
      return {
        ref: componentRef(path, dependency),
        dependsOn: [...dependencyNames]
          .map((name) => resolveDependencyPath(path, name))
          .filter(Boolean)
          .map((resolvedPath) =>
            componentRef(resolvedPath, packageLock.packages[resolvedPath])
          )
          .sort(),
      }
    }),
  ],
}
const sbomJson = `${JSON.stringify(sbom, null, 2)}\n`

const outputs = [
  ["docs/handover/dependency-inventory.md", markdown],
  ["docs/handover/sbom.cdx.json", sbomJson],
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
  console.error("Run npm run handover:generate and commit the generated evidence.")
  process.exit(1)
}

if (checkOnly) {
  console.log(
    `Verified handover dependency evidence: ${directDependencies.length} direct, ${installedPackages.length} locked packages`
  )
}
