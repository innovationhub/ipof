# Analytics configuration

The toolkit has an optional, provider-independent analytics adapter for PostHog
and Google Analytics 4 (GA4). It is disabled unless BHFT supplies a valid public
project identifier at build time. With the default consent mode, neither
provider is enabled and no analytics request is made until the host explicitly
grants consent.

## Build-time configuration

| Variable | Example | Behaviour |
| --- | --- | --- |
| `NEXT_PUBLIC_IPOF_POSTHOG_KEY` | `phc_…` | Enables PostHog only when a valid HTTPS host is also supplied |
| `NEXT_PUBLIC_IPOF_POSTHOG_HOST` | `https://eu.i.posthog.com` | PostHog collection origin |
| `NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID` | `G-ABC123DEF4` | Enables GA4 when it matches the `G-…` format |
| `NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE` | `required` | Defaults to `required`; `not-required` may be used only after BHFT records a lawful basis |

These identifiers are public browser configuration, not secrets. Do not add
provider admin keys or server credentials to the build.

The static-package verifier adds only the configured provider origins to each
route's Content Security Policy. With no analytics configuration, the package
keeps `script-src` and `connect-src` self-only.

## Host consent integration

The BHFT consent manager owns the consent record. The toolkit deliberately does
not persist a second consent choice. After the same-origin iframe has loaded,
the host can grant or revoke analytics:

```js
const toolkitWindow =
  document.querySelector("#ipof-toolkit-frame").contentWindow

await toolkitWindow.ipofAnalytics.setConsent("granted")
await toolkitWindow.ipofAnalytics.setConsent("denied")
```

The current state is available from
`toolkitWindow.ipofAnalytics.getConsent()`. A same-frame integration may instead
dispatch `ipof:analytics-consent` with `detail` set to `granted` or `denied`.
The host must reapply its current decision after every iframe load.

Revocation disables collection for the rest of the page session. With required
consent, events generated before consent remain in memory only and are
discarded if consent is denied.

## Event contract

Only these named events are emitted:

| Event | Allowed course properties |
| --- | --- |
| `toolkit_view` | None |
| `module_view` | Module identifier |
| `module_complete` | Module identifier, completed-module count |
| `resource_open` | Opaque resource identifier, optional module identifier |
| `resource_download` | Opaque resource identifier, optional module identifier |
| `quiz_start` | None |
| `quiz_complete` | Coarse score band, completed-module count |
| `progress_reset` | Completed-module count before reset |
| `analytics_error` | Provider, operation and fixed failure code |

Every event also carries the toolkit version and event time. Reflection text,
quiz answers, resource URLs and titles, learner identity, email addresses and
local-storage values are not part of the contract. Repeat views and
completions are deduplicated for the browser session.

Provider failures are isolated from learning, progress and storage. If one
configured provider fails, the other may receive the coarse
`analytics_error` event; raw error text is never sent.

## Provider controls

PostHog is initialised with autocapture, page views, page leaves, dead-click
capture, exception capture, performance capture, session recording, surveys,
feature flags and person profiles disabled. It uses memory-only persistence.
BHFT should preserve those restrictions in the PostHog project settings.

GA4 is configured with automatic page views, Google Signals and ad
personalisation disabled. BHFT should also disable Enhanced Measurement and
advertising features in the GA4 property so reporting remains limited to the
approved explicit event set.

## BHFT decisions required before production

BHFT must record:

1. which provider or providers are approved;
2. the production project identifiers and collection origins;
3. the lawful basis and whether consent is required;
4. the consent-manager integration owner and tested grant/revoke behaviour;
5. provider-side retention periods and access controls;
6. confirmation that PostHog project features and GA4 Enhanced Measurement are
   restricted as described above;
7. staging separation and the process for excluding staff/test traffic.

Until those decisions are complete, build and deploy with no analytics
variables.
