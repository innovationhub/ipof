# NHS Moderator Toolkit

Next.js migration of the Mental Health Forum Moderator Training toolkit from Xerte template `2880`.

The app is content-led, with no login or server-side learner tracking.
Progress and reflections stay in browser local storage.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- shadcn/ui on Base UI
- localStorage progress persistence
- SST and OpenNext on AWS
- Node.js unit tests
- Playwright e2e tests with axe checks

## Run locally

Use Node.js 24 and the pinned pnpm release. For SST development, use an
authenticated `ipof` AWS CLI profile for account `REDACTED_AWS_ACCOUNT_ID` and choose your
own stage name.

```sh
corepack enable
pnpm install --frozen-lockfile
AWS_PROFILE=ipof pnpm dev --stage dev-yourname
```

Open [http://localhost:3000](http://localhost:3000). Use `pnpm dev:next` to work
locally without AWS credentials.

## Validate the application

```sh
pnpm run lint
pnpm run typecheck
pnpm run typecheck:infra
pnpm run test
pnpm run build
pnpm run build:aws
pnpm exec playwright install chromium firefox webkit
pnpm run test:e2e
pnpm run test:compatibility
pnpm run test:hosting
pnpm run handover:verify
```

The production endpoint is [https://ipof.co.uk](https://ipof.co.uk). See
[AWS hosting and release](docs/hosting/aws.md) for local deployment using AWS
profile `ipof`, verification and rollback.

## Build a stakeholder release on GitHub

The **Build stakeholder release** workflow creates a downloadable static-site ZIP:

1. Open **Actions** in GitHub.
2. Select **Build stakeholder release**.
3. Select **Run workflow**.
4. Enter the public base path, such as `/moderator-toolkit`. Use `/` when the site
   will be hosted at the domain root.
5. Start the workflow and wait for the checks and build to finish.

The completed run creates a numbered GitHub prerelease and a 30-day workflow
artifact. Download the ZIP and serve its contents from a static webserver at
the configured path.

## Content

The migrated course data is generated from:

- `data/source/xerte-2880.xml`
- `scripts/generate-course-content.mjs`
- output: `src/content/generated/course-content.json`

Source discovery material remains in `discovery/Moderator Training Info & Content`.

## Documentation

- Product/design notes: `PRODUCT.md`, `DESIGN.md`
- Decision records: `docs/adr/`
- AWS custom domain: [IPOF domain runbook](docs/hosting/ipof-custom-domain.md)
- Analytics: [Consent and provider configuration](docs/hosting/analytics-configuration.md)
- Sentry: [Diagnostics and source-map setup](docs/hosting/sentry.md)
- QA screenshots: `artifacts/qa/`
- Release dependencies: `docs/handover/dependency-inventory.md`
