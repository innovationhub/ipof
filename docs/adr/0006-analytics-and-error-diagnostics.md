# ADR 0006 Analytics consent and error diagnostics

Accepted for implementation. Production activation follows verification of the
Google property settings, Sentry source maps and the deployment approval.
The project owner reviews stored Sentry issues and readable frames; the
implementation checks SDK ingestion and artifact uploads.
Sentry was deployed on 4 December 2026 with user approval. The owner subsequently
disabled Google's automatic collection, and the published tag was verified
before enabling consent-controlled GA4.

The standalone AWS site uses direct GA4 through the existing explicit-event
adapter with toolkit-owned consent. Its consent record is separate from course
progress and contains only a browser-local allow/reject choice. The BHFT iframe
package retains host-owned consent by default. The supplied GTM container is not
embedded because its automatically collected events extend beyond the governed
course event contract.

Google privacy defaults are queued globally before the first `js` command,
then repeated in the destination configuration. The upgraded Google tag
configures GA4 at bootstrap and ignores duplicate configurations, so a later
`config` alone does not suppress its initial page view. Live network checks
verify the governed event, sanitized URLs and absence of reflection markers.

Sentry provides application errors and sampled performance traces for the
Next.js browser, Node and Edge runtimes. Browser performance sampling requires
the analytics grant; withdrawal also discards queued performance envelopes.
Spans started before the current grant are discarded even after a later grant.
Technical error reporting and server fault diagnostics remain independent of
the optional browser analytics choice. It does not record learner accounts,
answers, browser progress or reflections. Replay, profiling, logs and metrics
are excluded. Automatic personal-data collection is disabled and error payloads
are scrubbed before sending.

The production build uploads source maps with a build-only secret and uses the
Git commit in its release identifier. Production deployment is local using
AWS profile `ipof`; the owner removed the Azure deployment pipeline on
4 December 2026. The source-map token stays in ignored `.env.local`.
CSP includes the exact ingestion origin, and the AWS
origin hashes dynamically rendered error-page scripts to preserve functional
error recovery.
