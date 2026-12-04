# AWS hosting and release

| Setting | Value |
| --- | --- |
| AWS account | `REDACTED_AWS_ACCOUNT_ID` |
| CLI profile and region | `ipof`, `eu-west-2` |
| CloudFront WAF region | `us-east-1` |
| SST production stage | `production` |
| Release method | Local SST deployment with AWS profile `ipof` |
| Site path | `/` at `https://ipof.co.uk` |
| Domain DNS zone | `YOUR_HOSTED_ZONE_ID` (Route 53) |
| Additional hostname | `www.ipof.co.uk` |

See the [domain runbook](ipof-custom-domain.md) for registration, certificate
renewal and DNS details. SST manages the production CloudFront aliases and
IPv4/IPv6 DNS records using the registered zone and the existing ACM certificate.

## Local development

Run `AWS_PROFILE=ipof pnpm dev --stage dev-yourname`. The wrapper checks
the target account before SST can bootstrap. The personal stage runs Next.js
locally and uses SST bootstrap resources in the workload account. Run
`pnpm dev:next` for credential-free local development.

## Local production release

The owner removed the Azure DevOps deployment pipeline on 4 December 2026.
Production releases run from this checkout using AWS profile `ipof`.
Keep `SENTRY_AUTH_TOKEN` in the ignored `.env.local` file for source-map uploads;
it is a build secret and is not included in the Lambda or browser.

Run lint, type checks, unit tests, browser tests and a production build before
release. For consent integration checks, use the test GA4 measurement ID
and a stub Sentry DSN, keeping the source-map token out of that test build:

The browser suite checks the SDK's actual sampling switch as consent changes.
Module content assertions use the rendered main area to exclude React's hidden
streaming buffers.

```sh
pnpm lint
pnpm typecheck
pnpm typecheck:infra
pnpm test
NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID=G-TEST123 \
  NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_OWNER=toolkit \
  NEXT_PUBLIC_SENTRY_DSN=https://public@sentry.invalid/67 \
  NEXT_PUBLIC_SENTRY_ENVIRONMENT=test SENTRY_AUTH_TOKEN='' pnpm test:e2e
```

Verify the target account is `REDACTED_AWS_ACCOUNT_ID`, then deploy and smoke-test:

```sh
aws --profile ipof sts get-caller-identity --query Account --output text
AWS_PROFILE=ipof IPOF_GA4_ENABLED=1 pnpm run deploy --stage production
IPOF_DEPLOYED_URL=https://ipof.co.uk pnpm test:deployed
```

Google's automatic collection settings were verified before activation. Keep
`IPOF_GA4_ENABLED=1` on subsequent releases to preserve consent-controlled GA4;
set it to `0` for a release with GA4 disabled. See the
[analytics controls](analytics-configuration.md) and [Sentry runbook](sentry.md).

SST attaches the existing `ipof-production-runtime-boundary` IAM policy to
production runtime roles. That policy is owned by the retained
`ipof-azure-federation` CloudFormation stack. Retain the stack while its boundary
is in use, even though the Azure deployment pipeline has been removed.

## Rollback

Redeploy the last known-good revision to the same production stage from a local
checkout with `AWS_PROFILE=ipof IPOF_GA4_ENABLED=1 pnpm run deploy --stage production`.
Wait for invalidation and run the same smoke tests. Keep the CloudFront
distribution and custom domain to preserve data already saved by browsers at
that origin.

The OpenNext package includes per-route CSP hashes generated from Next.js
HTML. The Lambda sends the policy for HTML responses. CloudFront hosts the
app at the origin root, and the separate BHFT export produces its own
subpath and iframe CSP. Dynamic error responses receive hashes for their actual
HTML so recovery controls and Sentry can run. Approved analytics and Sentry
ingestion origins are included in the build-time CSP configuration.
