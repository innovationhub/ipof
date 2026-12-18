/* eslint-disable @typescript-eslint/triple-slash-reference -- SST generates these global declarations. */
/// <reference path="./.sst/platform/config.d.ts" />
/* eslint-enable @typescript-eslint/triple-slash-reference */

export default $config({
  async app({ stage }) {
    const { loadAwsDeploymentConfig } = await import("./scripts/lib/aws-deployment-config.mjs")
    const { accountId, region } = loadAwsDeploymentConfig()
    return {
      name: "ipof",
      home: "aws",
      protect: stage === "production",
      removal: stage === "production" ? "retain" : "remove",
      providers: {
        aws: { region, allowedAccountIds: [accountId] },
      },
    }
  },
  async run() {
    const production = $app.stage === "production"
    const { loadAwsDeploymentConfig } = await import("./scripts/lib/aws-deployment-config.mjs")
    const { accountId, certificateArn, hostedZoneId } = loadAwsDeploymentConfig(production)
    if (production ? $dev : !$dev || !/^dev-[a-z0-9][a-z0-9-]{0,24}$/.test($app.stage)) {
      throw new Error("Use sst dev with a personal dev-<name> stage or deploy production")
    }

    const release = process.env.NEXT_PUBLIC_SENTRY_RELEASE ?? (production
      ? `ipof@${(await import("node:child_process"))
          .execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()}`
      : "")

    if (production) {
      const permissionsBoundary = `arn:aws:iam::${accountId}:policy/ipof-production-runtime-boundary`
      $util.runtime.registerStackTransformation(({ type, props, opts }) =>
        type === "aws:iam/role:Role"
          ? { props: { ...props, permissionsBoundary }, opts }
          : undefined
      )
    }

    const { createSiteFirewall } = await import("./infra/site-firewall")
    const firewall = production
      ? createSiteFirewall(accountId, process.env.IPOF_WAF_COUNT_ONLY === "1")
      : undefined

    const site = new sst.aws.Nextjs("Toolkit", {
      buildCommand: "pnpm build:aws",
      dev: { command: "pnpm dev:next", url: "http://localhost:3000" },
      environment: {
        IPOF_STATIC_EXPORT: "0",
        NEXT_PUBLIC_IPOF_BASE_PATH: "",
        ...(production ? {
          NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID: process.env.IPOF_GA4_ENABLED === "1" ? "G-WH62LJ4R8T" : "",
          NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_OWNER: "toolkit",
          NEXT_PUBLIC_SENTRY_DSN: "https://7fef3c93c6ee59db3f4cddfb8c98d7dd@itpiapi.lancaster.ac.uk:9000/67",
          NEXT_PUBLIC_SENTRY_ENVIRONMENT: "production",
          NEXT_PUBLIC_SENTRY_RELEASE: release,
        } : {}),
      },
      domain: production ? {
        name: "ipof.co.uk",
        aliases: ["www.ipof.co.uk"],
        cert: certificateArn,
        dns: sst.aws.dns({
          zone: hostedZoneId,
          transform: {
            record(args) {
              // CloudFront aliases do not support Route 53 target health checks.
              if (args.aliases) {
                args.aliases = $util.output(args.aliases).apply((aliases) =>
                  aliases.map((alias) => ({ ...alias, evaluateTargetHealth: false }))
                )
              }
            },
          },
        }),
      } : undefined,
      protection: "oac",
      server: { runtime: "nodejs24.x" },
      invalidation: { wait: true },
      transform: firewall ? {
        cdn: {
          webAclArn: firewall.arn,
          transform: { distribution: { isIpv6Enabled: true } },
        },
      } : undefined,
    })

    return { siteUrl: site.url }
  },
})
