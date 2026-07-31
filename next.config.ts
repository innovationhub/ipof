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

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: {
    unoptimized: true,
  },
}

export default nextConfig
