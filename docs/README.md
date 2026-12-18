# Documentation

These guides describe the current application. Client drafts, design sign-off
proposals, dated release evidence and private working notes are excluded.

## For organisations reusing the toolkit

- [Fork and deploy](../README.md#reuse-and-licence)
- [Static hosting and embedding](hosting/static-hosting.md)
- [Licence](../LICENSE) and [third-party notices](../NOTICE)

## For maintainers

- [Content sources and generation](content.md)
- [Learning navigation](navigation-journey.md)
- [AWS development, deployment and rollback](hosting/aws.md)
- [Analytics configuration and consent](hosting/analytics-configuration.md)
- [Error diagnostics and source maps](hosting/sentry.md)
- [Current architectural decisions](adr/)
- [Product context](../PRODUCT.md) and [design direction](../DESIGN.md)

## Testing

Run the lint, type, unit, browser and build checks listed in the repository
README. Install the browser used by the main suite when needed:

```sh
pnpm exec playwright install chromium
```

Additional checks are available for hosting changes:

```sh
pnpm test:hosting
pnpm exec playwright install firefox webkit
pnpm test:compatibility
IPOF_DEPLOYED_URL=https://ipof.co.uk pnpm test:deployed
```

Content parity and runtime asset inventories are reproducible files in
`data/generated/`, checked by `pnpm content:verify`. They describe the current
pinned content rather than a release sign-off.

Generate dependency evidence when needed with `pnpm handover:generate`.
It writes to ignored `build/handover/`; `pnpm handover:verify` checks that local
report. Do not commit release or dependency snapshots into the documentation.
