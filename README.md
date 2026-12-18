# Mental Health Forum Moderator Toolkit

A content-led training site developed through the iPOF Study at Lancaster
University. Learners can work through topics, use the glossary and resources,
and complete a quiz and private reflections. There are no learner accounts;
progress and reflections stay in the browser.

[Use the toolkit](https://ipof.co.uk) · [Documentation](docs/README.md)

## Reuse and licence

Charities and other organisations can fork this repository and host their own
copy. The code and technical documentation are [MIT licensed](LICENSE).
Training content and media retain their existing rights. Retain the licence,
training credits and [notices](NOTICE), check permissions for materials you
reuse, and replace organisation details and contact links.

For a static site without AWS:

1. Fork this repository and enable GitHub Actions if prompted.
2. Select **Actions → Build stakeholder release → Run workflow**.
3. Enter `/` for a domain root or the final path, such as `/training`.
4. Download the ZIP from your fork's **Releases** and upload its extracted
   contents to that path on an HTTPS static host.
5. Check navigation, media, downloads and accessibility before sharing it.

The site provides the same basic instructions at `/reuse`, linked from its footer.

## Run locally

Use Node.js 24 and the pinned pnpm release:

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev:next
```

Open http://localhost:3000. No AWS credentials are needed for local Next.js work.

## Build a static copy locally

```sh
pnpm content:generate
IPOF_PACKAGE_BASE_PATH=/ pnpm run build:bhft
```

Upload the contents of `out/`, including `LICENSE.txt` and `NOTICE.txt`.
Replace `/` with your final hosting path before building for a subdirectory.
See [static hosting](docs/hosting/static-hosting.md) for server and iframe settings.

## Validate changes

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm content:verify
pnpm media:verify
```

[Testing guidance](docs/README.md#testing) covers additional hosting checks and
local dependency reports. For production maintenance, see
[AWS deployment](docs/hosting/aws.md).

## Content and stack

Course data is generated from the pinned Xerte template 2880 XML in
`data/source/`. The generated course is schema-checked; original client drafts
are held privately outside the repository. See [content sources](docs/content.md).

The app uses Next.js App Router, React, TypeScript, Tailwind CSS and shadcn/ui.
Production uses SST/OpenNext on AWS; a static export supports other hosts.
Tests use the Node.js test runner and Playwright with accessibility checks.
