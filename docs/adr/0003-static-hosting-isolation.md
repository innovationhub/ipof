# ADR 0003: Static subpath package with iframe isolation

- Status: Accepted for implementation; BHFT deployment details pending confirmation

## Context

The toolkit must run without a Node.js server, support deployment below a BHFT path and avoid changing a host page's header, footer, navigation, controls, tokens or event handlers.

A Next.js App Router export is a complete HTML document. Injecting that document's generated CSS and JavaScript into an arbitrary host-page container would not provide a dependable isolation boundary: Tailwind preflight and third-party component styles intentionally include document-level rules, and future dependency updates could add more.

## Decision

Build the toolkit using Next.js static export and deploy the contents of `out/` at a configurable, build-time base path. The representative path is:

`/mental-health-forum-moderator-toolkit`

Embed the deployed entry point in a same-origin iframe identified by `#ipof-toolkit-frame`. The application itself owns `#ipof-toolkit` and prefixes its authored design tokens with `ipof`.

The iframe is the security and style-isolation boundary. It prevents framework resets, component animation names, CSS variables and application event handlers from sharing the host document. No toolkit custom events or host-page handler replacement are introduced. Its sandbox permits scripts, same-origin browser storage, downloads and user-activated external tabs; external tabs escape the toolkit sandbox.

The export includes `ipof-hosting-manifest.json`, containing:

- the configured base path and entry point;
- every packaged file's size and SHA-256 checksum;
- confirmation that no server runtime is required;
- a route-specific Content Security Policy using hashes for Next.js inline bootstrap scripts.

## Consequences

- BHFT can serve the output from ordinary static hosting without Node.js.
- Changing the mount path requires a rebuild because Next.js inlines `basePath`.
- Public assets and sanitised course HTML require explicit base-path prefixing; automated tests cover images, downloads, captions and media.
- The iframe must be given an appropriate responsive height. The toolkit may scroll inside that frame.
- Host response headers remain a deployment responsibility. Static export cannot implement Next.js `headers()`.
- The host and toolkit remain first-party on the same origin. Learner state remains browser-only and namespaced, but trusted scripts on that origin share the browser storage security boundary.
- If BHFT requires direct DOM injection instead of an iframe, that is a new architecture decision and requires a separate scoped-CSS/bundle implementation rather than removing this boundary casually.

## Rejected alternatives

### Inject the Next.js export into a host `div`

Rejected because a full exported document is not an embeddable fragment and framework-level globals cannot be guaranteed harmless across upgrades.

### Require `next start`

Rejected because it introduces a Node.js runtime and prevents delivery as an ordinary static package.

### Use an externally hosted cross-origin iframe

Not selected because the requirement is for a BHFT-hosted package. A dedicated BHFT subdomain remains compatible if stronger storage-origin separation is later required.
