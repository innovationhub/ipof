import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { readAwsDeploymentConfig } from "./aws-deployment-config.mjs"

const privateConfiguration = {
  IPOF_AWS_ACCOUNT_ID: "123456789012",
  IPOF_AWS_CERTIFICATE_ARN:
    "arn:aws:acm:us-east-1:123456789012:certificate/00000000-0000-0000-0000-000000000000",
  IPOF_AWS_HOSTED_ZONE_ID: "ZEXAMPLE",
}

describe("private AWS deployment configuration", () => {
  it("refuses deployment without an explicit valid account pin", () => {
    assert.throws(() => readAwsDeploymentConfig({}), /IPOF_AWS_ACCOUNT_ID/)
    assert.throws(
      () => readAwsDeploymentConfig({ IPOF_AWS_ACCOUNT_ID: "not-an-account" }),
      /IPOF_AWS_ACCOUNT_ID/
    )
  })

  it("allows personal development without production domain resources", () => {
    assert.equal(
      readAwsDeploymentConfig({ IPOF_AWS_ACCOUNT_ID: "123456789012" }).accountId,
      "123456789012"
    )
    assert.throws(
      () => readAwsDeploymentConfig({ IPOF_AWS_ACCOUNT_ID: "123456789012" }, true),
      /Production requires/
    )
  })

  it("rejects a certificate from another account or region", () => {
    for (const certificate of [
      privateConfiguration.IPOF_AWS_CERTIFICATE_ARN.replace("123456789012", "210987654321"),
      privateConfiguration.IPOF_AWS_CERTIFICATE_ARN.replace("us-east-1", "eu-west-2"),
    ]) {
      assert.throws(
        () => readAwsDeploymentConfig({ ...privateConfiguration, IPOF_AWS_CERTIFICATE_ARN: certificate }, true),
        /configured AWS account in us-east-1/
      )
    }
  })

  it("accepts a consistent production configuration and rejects malformed zones", () => {
    assert.equal(readAwsDeploymentConfig(privateConfiguration, true).hostedZoneId, "ZEXAMPLE")
    assert.throws(
      () => readAwsDeploymentConfig({ ...privateConfiguration, IPOF_AWS_HOSTED_ZONE_ID: "invalid/zone" }, true),
      /Route 53 hosted zone ID/
    )
  })
})
