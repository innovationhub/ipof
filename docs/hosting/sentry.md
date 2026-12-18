# Error diagnostics and source maps

Sentry is optional. Production configuration is supplied by SST; builds without
a public DSN leave capture disabled. Reflection text and learner identity must
never be attached to diagnostics.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | Public ingest address |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | Environment name |
| `NEXT_PUBLIC_SENTRY_RELEASE` | Release identifier; SST defaults to the Git commit |
| `SENTRY_AUTH_TOKEN` | Build-only token for source-map uploads |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_URL` | Source-map upload destination |

Store authentication tokens in ignored local environment files or the build
host's secret store. They are not passed to Lambda or the browser. Source-map
uploads are skipped when the token is absent. The upload configuration is in
`next.config.ts`; runtime privacy options are shared in `src/lib/sentry.ts`.

## Privacy and consent

Browser performance sampling is zero until analytics consent is granted and
10% in production after a grant. Withdrawal drops queued performance data;
a later grant accepts only spans started during that grant. Error capture is
independent of analytics consent. Server fault tracing samples at 10% in
production.

Replay, profiling, learner identity, breadcrumbs, logs, metrics and automatic
personal-data capture are disabled. The scrubber removes user/extra data,
request headers and bodies, URL queries/fragments and stack variables while
retaining technical error context. Never include learner input in an error
message or manually attached context.

## Verification

Use a temporary synthetic failure, then remove the trigger. Inspect the stored
issue and readable source frames in the configured Sentry project. A successful
ingest HTTP response alone does not confirm processing. Test the privacy
scrubber and browser consent behaviour through the existing unit/browser suites.
Do not commit verification events, release-specific reports or temporary routes.
