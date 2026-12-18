# AWS development and deployment

Production at https://ipof.co.uk uses SST and OpenNext. The configured workload
account, region, protected production stage, domain, certificate and hosted zone
are defined in `sst.config.ts`. Forks can use the static release instead, or
replace those settings with their own AWS resources.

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
