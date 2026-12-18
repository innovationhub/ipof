# Static hosting and embedding

The static package needs no Node.js runtime, learner accounts or database.
Use Node.js 24 and pnpm to build, or use the GitHub release workflow described
in the repository README.

```sh
pnpm install --frozen-lockfile
pnpm content:generate
IPOF_PACKAGE_BASE_PATH=/ pnpm run build:bhft
```

For a subdirectory, replace `/` with the final path, such as `/training`.
The path is fixed at build time. Upload the contents of `out/` to that path on
an HTTPS static host with directory-index support. Include the licence notices
and `ipof-hosting-manifest.json`; deploy files and manifest together.

## Server settings

For toolkit HTML, use the route-specific `Content-Security-Policy` values in the
hosting manifest. They include the inline script hashes generated for each
route. Rebuilds can change those hashes.

Recommended headers:

```text
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()
X-Robots-Tag: noindex, nofollow
```

Cache hashed `/_next/static/` assets immutably. Use short-lived or no-cache HTML
and manifests, and invalidate changed media when replacing a release.

## Optional iframe integration

An iframe keeps the toolkit's styles and controls separate from a host page:

```html
<iframe
  id="ipof-toolkit-frame"
  title="Mental Health Forum Moderator Training"
  src="/training/"
  sandbox="allow-downloads allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
></iframe>
```

The host controls width and responsive height. Its policy must allow the toolkit
in `frame-src`. The toolkit's generated `frame-ancestors` policy permits the
configured Berkshire host family and same-origin embedding; adapt it for your
own approved host when needed. Course video also requires the governed eStream
frame origin.

Progress and reflections remain local to the browser origin. Same-origin host
scripts can access that origin's storage; use a dedicated origin if the host
requires separation. Optional analytics needs the
[documented consent integration](analytics-configuration.md).

Run `pnpm test:hosting` when changing package paths, response policies or iframe
behaviour, and check media, downloads, navigation and accessibility on your host.
