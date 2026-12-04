# Sentry diagnostics

The Next.js SDK is pinned to `@sentry/nextjs` 11.23.0. The supplied self-hosted
project is `itpi/ipof` (numeric project 67) at
`https://itpiapi.lancaster.ac.uk:9000`. Browser, Node and Edge initialization share
privacy options; the browser adds consent-controlled sampling and transport.
Next.js request failures and the global error boundary use the framework hooks.

Deployed to `https://ipof.co.uk` on 4 December 2026 using AWS profile `ipof`,
with release `ipof@5362e88-workspace-ga4-20261204-1644`. Live browser checks confirmed
capture enabled, environment `production`, browser sampling at zero before
consent and 10% after consent, and user-information collection disabled.
Source-map upload succeeded during the production build. The Lambda contains
no auth token. Both deployed smoke
tests passed, including HTTPS, hydration/CSP, redirects, media and downloads.
The local resolver still cached the former registrar address, so these checks
used the actual domain against its CloudFront edge with TLS validation enabled.
Google's automatic collection settings were subsequently verified as disabled.

The deployment used the reviewed working tree. Commit the source and
infrastructure changes so future local releases can reproduce this configuration.

## Configuration

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | Public ingest address; absent means capture is disabled |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | `production` in SST, `development` for local verification |
| `NEXT_PUBLIC_SENTRY_RELEASE` | SST defaults to `ipof@` followed by the Git commit SHA |
| `SENTRY_AUTH_TOKEN` | Build-only `org:ci` secret for source-map uploads |
| `SENTRY_ORG` | `itpi` |
| `SENTRY_PROJECT` | `ipof` |
| `SENTRY_URL` | `https://itpiapi.lancaster.ac.uk:9000` |

SST supplies the public configuration only for production. The auth token is
never passed to the Lambda runtime or browser. Local credentials belong in the
ignored `.env.local`. The owner removed the Azure deployment pipeline;
production releases use local AWS profile `ipof`. Builds without a token skip
uploads, so keep the local build token available for production source maps.

The Next.js build wrapper uploads browser and server source maps when a token
is available, widens client artifact discovery and uses the compile-completion
hook before OpenNext packaging. Builds without a token skip uploads. Production
releases use a distinct commit-based release identifier. SST defaults to
`ipof@` followed by the current Git commit; `NEXT_PUBLIC_SENTRY_RELEASE` can
override that identifier for an explicitly named verification build.

## Privacy and signal scope

Error capture remains active independently of analytics consent. Browser
performance tracing samples only after the analytics choice is granted: 10%
in production and 100% during local development. The transport drops queued
performance data after withdrawal and excludes spans started before the
current grant, including after a later re-grant. A saved grant applies to the
initial page load. Server fault diagnostics retain 10% production sampling.
No replay, profiling, feedback widget or learner identity integration is installed.
Browser session tracking is removed and previous-trace linking is disabled.
Logs and metrics are
discarded, and breadcrumbs are disabled.

Automatic collection of user information, cookies, headers, request bodies,
query parameters, local variables, database payloads and AI/tool inputs and
outputs is disabled. The final error scrubber removes user, extra and breadcrumb
data, retains only technical contexts, strips URL queries/fragments and removes
frame variables. The browser tracing gate reads only the saved analytics
consent choice; it does not read course progress or reflection fields.
Error messages and stacks still describe
application failures; never include learner input in a thrown error or manually
attached diagnostic context.

The CSP permits only the configured Sentry HTTPS origin for ingestion. Error
pages receive hashes from their actual rendered HTML so the global boundary can
hydrate and provide working retry controls without relaxing script policy.

## Verification

Use a temporary failure in the actual running app, then remove the trigger.
Confirm the issue in the Sentry UI or authenticated API and inspect readable frames;
an HTTP 200 from the envelope endpoint alone is not proof that a stored issue
was processed. Repeat against a production build after uploading source maps.

Local browser verification on 4 December 2026 exercised the real initialization,
returned HTTP 200 from project 67's envelope endpoint and showed the source file
and line in the outgoing event. Synthetic reflection/storage/query markers were
absent. The project owner will review the stored issue and readable frames in Sentry.
No temporary verification route is part of the release.

The production verification error is **IPOF Sentry source-map verification
2026-12-04-1540**, in environment `verification` and release
`ipof@5362e88-verification-20261204`. The build reported successful source-map
uploads before the error was sent. Search for that title in project 67 to review
the stored issue and its source context. The trigger has been removed.

[Open the verification search](https://itpiapi.lancaster.ac.uk:9000/organizations/itpi/issues/?project=67&query=IPOF%20Sentry%20source-map%20verification).
The final verification event identifier was `f42417d67ef74b81ae769be9d7cc270e`.

## Local deployment

Use `AWS_PROFILE=ipof IPOF_GA4_ENABLED=1 pnpm run deploy --stage production`
after the checks in the [AWS release runbook](aws.md). The source-map token is
read only during the build. Smoke-test `https://ipof.co.uk` after invalidation.
