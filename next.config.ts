import type { NextConfig } from "next"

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

export default nextConfig
