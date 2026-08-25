# NHS Moderator Toolkit

Next.js migration of the Mental Health Forum Moderator Training toolkit from Xerte template `2880`.

The app is static and content-led. It has no login or server-side learner tracking.
Progress and reflection state is stored in browser local storage.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- shadcn/ui on Base UI
- localStorage progress persistence
- Vitest unit tests
- Playwright e2e tests with axe checks

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm run content:generate
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Validate the application

```sh
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
pnpm run test:e2e
pnpm run test:hosting
pnpm run handover:verify
```

## Build a stakeholder release on GitHub

The **Build stakeholder release** workflow creates a downloadable static-site ZIP:

1. Open **Actions** in GitHub.
2. Select **Build stakeholder release**.
3. Select **Run workflow**.
4. Enter the public base path, such as `/moderator-toolkit`. Use `/` when the site
   will be hosted at the domain root.
5. Start the workflow and wait for the checks and build to finish.

The completed run creates a numbered GitHub prerelease and a 30-day workflow
artifact. Download the ZIP and extract its contents at the configured path on a
static webserver. The ZIP excludes the Lancaster-only Cosign configuration. Do
not open `index.html` directly from the filesystem.

## Content

The migrated course data is generated from:

- `data/source/xerte-2880.xml`
- `scripts/generate-course-content.mjs`
- output: `src/content/generated/course-content.json`

Source discovery material remains in `discovery/Moderator Training Info & Content`.

## Documentation

- Product/design notes: `PRODUCT.md`, `DESIGN.md`
- Decision records: `docs/adr/`
- QA screenshots: `artifacts/qa/`
- Release and handover pack: `docs/handover/README.md`
