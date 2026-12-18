import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

import { analyticsCsp, pageCsp } from "./lib/page-csp.mjs"

const root = process.cwd()
const outputDir = path.join(root, "out")
const configuredBasePath =
  process.argv.find((argument) => argument.startsWith("--base-path="))?.split("=")[1] ??
  process.env.NEXT_PUBLIC_IPOF_BASE_PATH ??
  ""
const basePath =
  configuredBasePath === "/" ? "" : configuredBasePath.replace(/\/+$/, "")

if (!fs.existsSync(outputDir)) {
  throw new Error("Static export is missing: run next build first")
}

function filesBelow(directory, prefix = "") {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = path.posix.join(prefix, entry.name)
    const absolutePath = path.join(directory, entry.name)
    return entry.isDirectory()
      ? filesBelow(absolutePath, relativePath)
      : [relativePath]
  })
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex")
}

const analytics = analyticsCsp()

const files = filesBelow(outputDir).sort()
const requiredFiles = [
  "LICENSE.txt",
  "NOTICE.txt",
  "index.html",
  "accessibility/index.html",
  "glossary/index.html",
  "quiz/index.html",
  "resources/index.html",
  "reuse/index.html",
  "modules/topic-1-overview/index.html",
  "downloads/five-ways-to-wellbeing.pdf",
  "media/videos/overview.mp4",
]
for (const requiredFile of requiredFiles) {
  if (!files.includes(requiredFile)) {
    throw new Error(`Static package is missing ${requiredFile}`)
  }
}

const forbiddenPackageFiles = files.filter((file) =>
  /(^|\/)(?:\.env|package(?:-lock)?\.json|next\.config|server\.js)$/i.test(file)
)
if (forbiddenPackageFiles.length) {
  throw new Error(`Server/configuration files leaked: ${forbiddenPackageFiles.join(", ")}`)
}

const textFiles = files.filter((file) => /\.(?:css|html|js|json|txt)$/i.test(file))
const text = textFiles
  .map((file) => fs.readFileSync(path.join(outputDir, file), "utf8"))
  .join("\n")

if (/xerte\.lancaster|safelinks\.protection\.outlook|youtubeFwatch/i.test(text)) {
  throw new Error("Retired or malformed runtime reference is present in static output")
}
if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|AKIA[0-9A-Z]{16}/.test(text)) {
  throw new Error("Potential credential material is present in static output")
}
if (!text.includes('id="ipof-toolkit"')) {
  throw new Error("Toolkit root selector is missing from static output")
}

const htmlFiles = files.filter((file) => file.endsWith(".html"))
const routeCsp = {}
for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(outputDir, file), "utf8")
  const localReferences = [
    ...html.matchAll(/\b(?:href|src)="(\/(?!\/)[^"]*)"/gi),
  ].map((match) => match[1])

  if (basePath) {
    const invalid = localReferences.filter(
      (reference) =>
        reference !== basePath &&
        !reference.startsWith(`${basePath}/`)
    )
    if (invalid.length) {
      throw new Error(
        `${file} contains root-only references: ${[...new Set(invalid)].join(", ")}`
      )
    }
  }

  routeCsp[file] = pageCsp(html, {
    frameAncestors: "'self' https://*.berkshirehealthcare.nhs.uk",
    analytics,
  })
}

const manifest = {
  schemaVersion: 1,
  application: "Mental Health Forum Moderator Training",
  rootSelector: "#ipof-toolkit",
  isolation: "same-origin-iframe",
  basePath,
  entryPoint: `${basePath}/`,
  serverRuntimeRequired: false,
  securityHeadersRequiredAtHost: true,
  analytics: {
    consentMode:
      process.env.NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE === "not-required"
        ? "not-required"
        : "required",
    providers: {
      posthog: analytics.posthog,
      ga4: analytics.ga4,
    },
    scriptOrigins: analytics.scriptOrigins,
    connectOrigins: analytics.connectOrigins,
    identifiersIncludedInManifest: false,
  },
  files: files
    .filter((file) => file !== "ipof-hosting-manifest.json")
    .map((file) => {
      const buffer = fs.readFileSync(path.join(outputDir, file))
      return {
        path: file,
        sizeBytes: buffer.length,
        sha256: sha256(buffer),
      }
    }),
  contentSecurityPolicyByHtml: routeCsp,
}

fs.writeFileSync(
  path.join(outputDir, "ipof-hosting-manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
)

const totalBytes = manifest.files.reduce((sum, file) => sum + file.sizeBytes, 0)
console.log(
  `Verified server-free static package: ${manifest.files.length} files, ${Math.ceil(
    totalBytes / 1024 / 1024
  )} MB, base path ${basePath || "/"}`
)
