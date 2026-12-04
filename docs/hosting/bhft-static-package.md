# BHFT static package handover

## Contract requiring BHFT confirmation

| Setting | Implementation default | Confirmation required |
| --- | --- | --- |
| Mount path | `/mental-health-forum-moderator-toolkit` | Final production and staging paths |
| Host selector | `#ipof-toolkit-frame` | Host template ownership and naming |
| Application root | `#ipof-toolkit` | No change expected |
| Isolation | Same-origin iframe | Confirm iframe is permitted |
| Frame ancestors | `'self' https://*.berkshirehealthcare.nhs.uk` | Exact production/staging origins |
| Frame height | Host-controlled, minimum 900 px in the fixture | Responsive host-page rule |
| Indexing | `noindex, nofollow` metadata and header guidance | Launch policy |
| Analytics | Disabled; consent required if configured | Provider approval, identifiers, retention and consent-manager integration |

The delivered application has no dependency on or link to the retiring implementation.

## Build the deployable package

Requirements: Node.js 22 and npm are build-time tools only.

```sh
pnpm install --frozen-lockfile
pnpm run content:generate
pnpm run build:bhft
```

The deployable package is `out/`. It contains HTML, CSS, JavaScript, images, media, captions, downloads and `ipof-hosting-manifest.json`. Do not deploy `.next/`, source files, `node_modules/`, environment files or repository configuration.

To use another approved path:

```sh
IPOF_PACKAGE_BASE_PATH=/approved/path npm run build:bhft
```

The value must be empty or a root-relative path beginning with `/`. A path change requires a rebuild.

Deploy the **contents** of `out/` so that `out/index.html` is served at the configured mount path. Directory-index support is required because routes use trailing slashes.

## Embed in the host page

```html
<iframe
  id="ipof-toolkit-frame"
  title="Mental Health Forum Moderator Training"
  src="/mental-health-forum-moderator-toolkit/"
  sandbox="allow-downloads allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
></iframe>
```

The host owns width, height and surrounding layout. A starting rule is:

```css
#ipof-toolkit-frame {
  display: block;
  width: 100%;
  min-height: max(900px, 100dvh);
  border: 0;
}
```

Do not copy the export's styles or scripts into the host document. The iframe is the deliberate isolation boundary.

The popup permissions are required because reviewed external resources deliberately open in a new tab. `allow-popups-to-escape-sandbox` prevents the destination page inheriting the toolkit sandbox.

## Required response behaviour

Configure these headers for toolkit HTML:

```text
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()
X-Robots-Tag: noindex, nofollow
```

Set the route-specific `Content-Security-Policy` value from `ipof-hosting-manifest.json`. Each HTML file has its own script hashes. The policy:

- loads scripts, styles, fonts, images and media only from the package origin;
- permits frames from Lancaster eStream for the Topic 4 video;
- permits inline styles required by generated progress/layout state;
- does not permit inline script without a recorded hash;
- prevents plugins and restricts form, base and framing behaviour;
- allows only approved BHFT ancestors.

The BHFT host page also needs `frame-src 'self'` (or the exact dedicated toolkit origin).

Do not replace the per-route hashes with a blanket `script-src 'unsafe-inline'`. Rebuilds may change hashes, so deploy the manifest and files as one atomic package.

Optional analytics origins are added to the policy only when valid provider
configuration is supplied at build time. See
[Analytics configuration](./analytics-configuration.md) for the exact consent,
event and provider contract.

Recommended caching:

- hashed `/_next/static/` files: long-lived immutable caching;
- versioned course media/assets: long-lived caching with package-version invalidation;
- HTML, `robots.txt` and the hosting manifest: short-lived or no-cache so releases can be replaced coherently.

## Privacy and dependencies

- No secrets or server configuration are packaged.
- No login, learner API or server-side progress store is used.
- Progress, reflections and quiz results remain in namespaced browser local storage.
- Course media, captions, images and downloads are local.
- External resources are ordinary user-activated links. They are not fetched during page load, so a blocked destination cannot prevent course content or progress from working.
- Analytics is disabled by default. When BHFT configures a provider, the
  toolkit exposes a narrow consent API and emits only the approved event
  contract after consent. Reflection text, quiz answers and learner identity
  are excluded.

Trusted scripts on the same BHFT origin can technically access same-origin local storage. If BHFT requires browser-origin isolation from all host scripts, serve the package from a dedicated approved BHFT subdomain and update `frame-src` / `frame-ancestors`.

## Verification

```sh
npm run test
npm run test:hosting
npm run test:e2e
```

`npm run test:hosting` builds the exact non-root package, serves it with its generated CSP, embeds it in a deliberately conflicting representative host shell, and checks desktop/mobile isolation, navigation, local assets, local progress and external-link failure independence.

Before release, confirm:

1. production and staging paths;
2. exact allowed frame ancestors;
3. iframe and sandbox approval;
4. host-controlled responsive height;
5. indexing policy;
6. cache invalidation and atomic upload mechanism;
7. analytics provider, consent, retention and project controls, or confirmation
   that analytics remains disabled.
