import { execFileSync, spawnSync } from "node:child_process"
import { loadAwsDeploymentConfig } from "./lib/aws-deployment-config.mjs"
const [command, stageFlag, stage, ...extra] = process.argv.slice(2)
const personal = /^dev-[a-z0-9][a-z0-9-]{0,24}$/.test(stage ?? "")
if (stageFlag !== "--stage" || extra.length || !(
  (command === "dev" && personal) || (command === "deploy" && stage === "production")
)) {
  console.error("Use pnpm dev --stage dev-<name> or pnpm run deploy --stage production")
  process.exit(1)
}

let configuration
try {
  configuration = loadAwsDeploymentConfig(command === "deploy")
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
const { accountId, region } = configuration
const env = { ...process.env, AWS_REGION: region, AWS_DEFAULT_REGION: region }
const pipeline = command === "deploy" && env.TF_BUILD?.toLowerCase() === "true"
let actualAccount
try {
  if (!pipeline) {
    const credentials = JSON.parse(execFileSync("aws", [
      "--profile", env.AWS_PROFILE || "ipof", "configure", "export-credentials", "--format", "process",
    ], { env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }))
    env.AWS_ACCESS_KEY_ID = credentials.AccessKeyId
    env.AWS_SECRET_ACCESS_KEY = credentials.SecretAccessKey
    env.AWS_SESSION_TOKEN = credentials.SessionToken
  }
  if (!env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY || (pipeline && !env.AWS_SESSION_TOKEN)) {
    throw new Error("Missing AWS credentials")
  }
  // Use the same resolved credentials for STS and SST's bootstrap and providers.
  delete env.AWS_PROFILE
  delete env.AWS_DEFAULT_PROFILE
  env.SST_AWS_NO_PROFILE = "1"
  actualAccount = execFileSync("aws", [
    "sts", "get-caller-identity", "--query", "Account", "--output", "text",
  ], { env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim()
} catch {
  console.error("Unable to verify AWS credentials for the configured deployment account")
  process.exit(1)
}
if (actualAccount !== accountId) {
  console.error("AWS credentials do not match IPOF_AWS_ACCOUNT_ID")
  process.exit(1)
}

const result = spawnSync("sst", [command, "--stage", stage], {
  env,
  stdio: "inherit",
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
