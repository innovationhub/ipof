import { spawnSync } from "node:child_process"
import { copyFileSync } from "node:fs"
import path from "node:path"

const defaultBasePath = "/mental-health-forum-moderator-toolkit"
const configuredBasePath =
  process.env.IPOF_PACKAGE_BASE_PATH ?? defaultBasePath
const basePath =
  configuredBasePath === "/" ? "" : configuredBasePath.replace(/\/+$/, "")

if (basePath && !basePath.startsWith("/")) {
  throw new Error("IPOF_PACKAGE_BASE_PATH must be empty or begin with /")
}

const environment = {
  ...process.env,
  IPOF_STATIC_EXPORT: "1",
  NEXT_PUBLIC_IPOF_BASE_PATH: basePath,
}
const nextCli = path.resolve("node_modules/next/dist/bin/next")
const next = spawnSync(process.execPath, [nextCli, "build", "--webpack"], {
  env: environment,
  stdio: "inherit",
})
if (next.status !== 0) process.exit(next.status ?? 1)

for (const name of ["LICENSE", "NOTICE"]) {
  copyFileSync(path.resolve(name), path.resolve("out", `${name}.txt`))
}

const verify = spawnSync(
  process.execPath,
  ["scripts/verify-static-package.mjs", `--base-path=${basePath}`],
  {
    env: environment,
    stdio: "inherit",
  }
)
process.exit(verify.status ?? 1)
