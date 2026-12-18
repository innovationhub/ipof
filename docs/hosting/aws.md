# AWS development and deployment

Production at https://ipof.co.uk uses SST and OpenNext. The configured workload
account, certificate and hosted zone are supplied privately. The production
stage and domain behaviour are defined in `sst.config.ts`. Forks can use the
static release instead, or configure their own AWS resources.

## Private configuration

Set these variables in ignored `.env.local` or the deployment environment:

| Variable | Purpose |
| --- | --- |
| `IPOF_AWS_ACCOUNT_ID` | Required account pin, checked against the resolved AWS credentials |
| `IPOF_AWS_REGION` | Workload region; defaults to `eu-west-2` |
| `IPOF_AWS_CERTIFICATE_ARN` | Production ACM certificate in `us-east-1`, belonging to the pinned account |
| `IPOF_AWS_HOSTED_ZONE_ID` | Production Route 53 hosted zone |

Do not commit real account IDs or resource identifiers. The deployment wrapper
and SST load the same private configuration. Production requires the certificate
and hosted zone; personal development only requires the account pin.

The retained federation template also takes `ExpectedAccountId` as a private
parameter when creating or updating its stack.

## Development

Use Node.js 24, the pinned pnpm release and an authenticated `ipof` AWS profile
for the configured account. The profile must name an assigned SSO role.

```sh
pnpm install --frozen-lockfile
AWS_PROFILE=ipof pnpm dev --stage dev-yourname
```

Personal stages use the `dev-<name>` convention. Use `pnpm dev:next` for local
Next.js work without AWS credentials.

## Production release

Run the repository checks before release. If needed, refresh SSO authentication
with `aws sso login --profile ipof`. The deployment wrapper verifies the target
account before SST runs.

```sh
AWS_PROFILE=ipof IPOF_GA4_ENABLED=1 pnpm run deploy --stage production
IPOF_DEPLOYED_URL=https://ipof.co.uk pnpm test:deployed
```

Preserve `IPOF_GA4_ENABLED=1` to keep the configured consent-controlled analytics;
use `0` to disable it. Provider settings must follow the
[analytics contract](analytics-configuration.md). A build-only source-map token
may be provided through ignored `.env.local`; see [Sentry](sentry.md).

SST manages CloudFront aliases, IPv4/IPv6 DNS records, cache invalidation and
runtime roles. Retain the IAM permissions boundary and the CloudFormation stack
that owns it while runtime roles use it. Production resources are protected and
retained on removal.

## Domain and response policy

Maintain the domain's automatic renewal, registrar contact verification and
certificate renewal. DNS changes belong in the configured hosted zone; changes
to aliases or certificates belong in SST. Keep HTTPS working for both the main
and `www` hostnames.

OpenNext packaging generates route-specific Content Security Policy hashes.
Deploy assets and runtime together and wait for invalidation. Learner state
remains in local storage; changing the browser origin affects access to existing
saved progress and reflections.

## Rollback

Check out the last known-good revision and redeploy it to the same production
stage, preserving the domain and analytics setting. Wait for invalidation and
run the deployed smoke tests.
