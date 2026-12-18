import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { loadEnvFile } from "node:process"

export function readAwsDeploymentConfig(environment = process.env, production = false) {
  const accountId = environment.IPOF_AWS_ACCOUNT_ID?.trim()
  if (!accountId || !/^\d{12}$/.test(accountId)) {
    throw new Error("Set IPOF_AWS_ACCOUNT_ID in private deployment configuration")
  }

  const region = environment.IPOF_AWS_REGION?.trim() || "eu-west-2"
  const certificateArn = environment.IPOF_AWS_CERTIFICATE_ARN?.trim()
  const hostedZoneId = environment.IPOF_AWS_HOSTED_ZONE_ID?.trim()

  if (certificateArn) {
    const certificateAccount = certificateArn.match(
      /^arn:aws:acm:us-east-1:(\d{12}):certificate\/[0-9a-f-]+$/
    )?.[1]
    if (certificateAccount !== accountId) {
      throw new Error("The ACM certificate must belong to the configured AWS account in us-east-1")
    }
  }
  if (hostedZoneId && !/^Z[A-Z0-9]+$/.test(hostedZoneId)) {
    throw new Error("IPOF_AWS_HOSTED_ZONE_ID must be a Route 53 hosted zone ID")
  }
  if (production && (!certificateArn || !hostedZoneId)) {
    throw new Error("Production requires IPOF_AWS_CERTIFICATE_ARN and IPOF_AWS_HOSTED_ZONE_ID")
  }

  return { accountId, region, certificateArn, hostedZoneId }
}

export function loadAwsDeploymentConfig(production = false) {
  const localEnvironment = resolve(".env.local")
  if (existsSync(localEnvironment)) loadEnvFile(localEnvironment)
  return readAwsDeploymentConfig(process.env, production)
}
