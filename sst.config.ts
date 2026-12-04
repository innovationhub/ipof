/* eslint-disable @typescript-eslint/triple-slash-reference -- SST generates these global declarations. */
/// <reference path="./.sst/platform/config.d.ts" />
/* eslint-enable @typescript-eslint/triple-slash-reference */

const accountId = "REDACTED_AWS_ACCOUNT_ID"
const region = "eu-west-2"

export default $config({
  app({ stage }) {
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
    if (production ? $dev : !$dev || !/^dev-[a-z0-9][a-z0-9-]{0,24}$/.test($app.stage)) {
      throw new Error("Use sst dev with a personal dev-<name> stage or deploy production")
    }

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
      environment: { IPOF_STATIC_EXPORT: "0", NEXT_PUBLIC_IPOF_BASE_PATH: "" },
      protection: "oac",
      server: { runtime: "nodejs24.x" },
      invalidation: { wait: true },
      transform: firewall ? { cdn: { webAclArn: firewall.arn } } : undefined,
    })

    return { siteUrl: site.url }
  },
})
