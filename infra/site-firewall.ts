function visibility(metricName: string) {
  return { metricName, cloudwatchMetricsEnabled: true, sampledRequestsEnabled: false }
}

export function createSiteFirewall(accountId: string, countOnly: boolean) {
  const provider = new aws.Provider("CloudFrontRegion", {
    region: "us-east-1",
    allowedAccountIds: [accountId],
  })
  const options = { provider }
  const name = "ipof-production-site"
  const firewall = new aws.wafv2.WebAcl("ToolkitFirewall", {
    name,
    scope: "CLOUDFRONT",
    defaultAction: { allow: {} },
    visibilityConfig: visibility(name),
    rules: [
      {
        name: "CoreRules",
        priority: 0,
        overrideAction: countOnly ? { count: {} } : { none: {} },
        statement: {
          managedRuleGroupStatement: {
            vendorName: "AWS",
            name: "AWSManagedRulesCommonRuleSet",
          },
        },
        visibilityConfig: visibility("CoreRules"),
      },
      {
        name: "PerIpRateLimit",
        priority: 1,
        action: countOnly ? { count: {} } : { block: {} },
        statement: {
          rateBasedStatement: {
            aggregateKeyType: "IP",
            evaluationWindowSec: 300,
            limit: 2000,
          },
        },
        visibilityConfig: visibility("PerIpRateLimit"),
      },
    ],
  }, options)

  const logs = new aws.cloudwatch.LogGroup("ToolkitFirewallLogs", {
    name: `aws-waf-logs-${name}`,
    retentionInDays: 14,
  }, options)
  new aws.wafv2.WebAclLoggingConfiguration("ToolkitFirewallLogging", {
    resourceArn: firewall.arn,
    logDestinationConfigs: [logs.arn],
    redactedFields: [
      { queryString: {} },
      { singleHeader: { name: "authorization" } },
      { singleHeader: { name: "cookie" } },
    ],
    loggingFilter: {
      defaultBehavior: "DROP",
      filters: [{
        behavior: "KEEP",
        requirement: "MEETS_ANY",
        conditions: [{ actionCondition: { action: countOnly ? "COUNT" : "BLOCK" } }],
      }],
    },
  }, options)

  return firewall
}
