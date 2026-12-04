import type { NextConfig } from "next"
import { withSentryConfig } from "@sentry/nextjs/config"

const configuredBasePath = process.env.NEXT_PUBLIC_IPOF_BASE_PATH ?? ""
const basePath =
  configuredBasePath === "/"
    ? ""
    : configuredBasePath.replace(/\/+$/, "")

if (basePath && (!basePath.startsWith("/") || basePath.includes("://"))) {
  throw new Error(
    "NEXT_PUBLIC_IPOF_BASE_PATH must be empty or a root-relative path beginning with /"
  )
}

const staticExport = process.env.IPOF_STATIC_EXPORT === "1"

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" } : { poweredByHeader: false }),
  trailingSlash: true,
  basePath: staticExport ? basePath : "",
  env: {
    NEXT_PUBLIC_IPOF_BASE_PATH: staticExport ? basePath : "",
  },
  images: {
    unoptimized: true,
  },
}

const authToken = process.env.SENTRY_AUTH_TOKEN?.trim()
const uploadSourceMaps = Boolean(
  process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() && authToken && !authToken.startsWith("$(")
)
const release = process.env.NEXT_PUBLIC_SENTRY_RELEASE ?? "ipof@0.1.0"

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG ?? "itpi",
  project: process.env.SENTRY_PROJECT ?? "ipof",
  sentryUrl: process.env.SENTRY_URL ?? "https://itpiapi.lancaster.ac.uk:9000",
  authToken: uploadSourceMaps ? authToken : undefined,
  release: { name: release },
  silent: !process.env.CI,
  sourcemaps: { disable: !uploadSourceMaps },
  widenClientFileUpload: true,
  useRunAfterProductionCompileHook: true,
  webpack: { treeshake: { removeDebugLogging: true } },
})
