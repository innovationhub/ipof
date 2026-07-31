# NHS Moderator Toolkit

Next.js migration of the Mental Health Forum Moderator Training toolkit from Xerte template `2880`.

The app is static/content-led: no login, no server-side learner tracking, and progress/reflection state is stored in browser local storage.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- shadcn/ui on Base UI
- localStorage progress persistence
- Vitest unit tests
- Playwright e2e tests with axe checks

## Run Locally

```sh
npm install
npm run content:generate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Validate

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm run test:hosting
npm run handover:verify
```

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
