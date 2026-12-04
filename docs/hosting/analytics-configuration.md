# Analytics configuration

The toolkit has an optional, provider-independent analytics adapter for PostHog
and Google Analytics 4 (GA4). It is disabled without a valid public project
identifier at build time. With required consent, no provider script or analytics
request is made until consent is granted.

## Build-time configuration

| Variable | Example | Behaviour |
| --- | --- | --- |
| `NEXT_PUBLIC_IPOF_POSTHOG_KEY` | `phc_…` | Enables PostHog only when a valid HTTPS host is also supplied |
| `NEXT_PUBLIC_IPOF_POSTHOG_HOST` | `https://eu.i.posthog.com` | PostHog collection origin |
| `NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID` | `G-ABC123DEF4` | Enables GA4 when it matches the `G-…` format |
| `NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE` | `required` | Defaults to `required`; `not-required` may be used only after BHFT records a lawful basis |
| `NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_OWNER` | `toolkit` | Defaults to `host`; `toolkit` supplies an accessible consent banner and preferences dialog |

These identifiers are public browser configuration, not secrets. Do not add
provider admin keys or server credentials to the build.

The static-package verifier adds only the configured provider origins to each
route's Content Security Policy. With no analytics configuration, the package
keeps `script-src` and `connect-src` self-only.

## Host consent integration

With the default `host` owner, the BHFT consent manager owns the consent record
and the toolkit does not persist a second choice. After the same-origin iframe has loaded,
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

## Standalone IPOF consent

The AWS production configuration uses the `toolkit` owner. Learners can allow or
reject analytics with equally prominent buttons, and change their choice through
**Analytics preferences** in the navigation. Only `granted` or `denied` is saved
under `ipof:analytics-consent:v1` in local storage. It is independent of course
progress and contains no learner answers. If storage is unavailable, the choice
applies to the current visit and the next visit asks again.

Revocation disables collection for the rest of the page session. With required
consent, events generated before consent remain in memory only and are
discarded if consent is denied.

The same choice controls Sentry browser performance tracing. Sampling is zero
until consent is granted, and the browser transport discards queued spans on
withdrawal. A later grant accepts only spans started during the current grant,
so previous or declined-period performance data is not sent retrospectively.
Technical error reporting remains active independently of analytics consent.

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

GA4 is configured with automatic page views, Google Signals, advertising
consent, ad personalisation, user-provided data and enhanced conversions disabled.
Revocation sends a consent update and sets Google's measurement-ID opt-out flag.
Google's standard page context contains only the current origin/path; query
strings and fragments are stripped, and referrers are reduced to their origin.
These restrictions are set globally before the first `js` command, as well as
in the destination configuration. The upgraded Google tag container configures
GA4 during bootstrap and ignores duplicate configurations; setting only the
later `config` would allow its initial automatic page view and raw page URL.
Enhanced Measurement and automatic user-provided data collection must also be
disabled in the Google property/tag settings; the client settings do not replace
those controls.

IPOF uses the direct GA4 adapter for `G-WH62LJ4R8T`. It does not embed
`GTM-KBSZK86H`. Before enabling the production measurement ID, verify the published
tag no longer enables automatic form, search, scroll, download, video, history or
personal-data collection. The published tag was rechecked on 4 December 2026
after the owner saved the property settings: automatic event detection is off,
the Enhanced Measurement listeners are absent, automatic and manual
user-provided data detection are off, and Google Signals is disabled.
The SST deployment requires `IPOF_GA4_ENABLED=1` to include the production
measurement ID; its default is off. Set this deployment variable only after
verifying those property controls. Local browser checks use a stub measurement ID.

Deployed locally on 4 December 2026 using AWS profile `ipof`, with release
`ipof@5362e88-workspace-ga4-20261204-1644`. Live checks verified no Google script,
GA requests or GA cookies before consent; the governed `toolkit_view` event after
Allow; zero browser trace sampling before consent and 10% after it; and no
further GA requests after Reject or a reload with the saved rejection.
Synthetic reflection, URL-query and fragment markers were absent from outgoing
third-party requests. No automatic page view or CSP violation was observed.
A separate normal request to Google's collection endpoint returned HTTP 204.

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
