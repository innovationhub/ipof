# Repository Instructions

<!-- BEGIN:nextjs-agent-rules -->

## Next.js 16 Note

This project uses the current Next.js scaffold. Next APIs and conventions may differ from older assumptions. Read relevant files in `node_modules/next/dist/docs/` before changing routing, layout, server/client component boundaries, or accessibility behaviour.

<!-- END:nextjs-agent-rules -->

## Project

This repo contains a Next.js migration of the Mental Health Forum Moderator Training toolkit from Xerte. Production runs on AWS, with an optional static package for other hosts.

The product is a content-led learning tool, not a marketing site. Build the actual learning experience first.


## Non-Negotiables

- Use Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui.
- No login, no user accounts, no server-side learner tracking.
- Persist module progress in browser local storage.
- Treat reflection answers as local/private. Do not send them to a server.
- Preserve the training content and module structure unless an explicit project requirement says otherwise.
- Keep accessibility central: semantic HTML, keyboard navigation, focus states, colour contrast, image alt text, video transcripts/captions, unique page titles, route-announced H1s, and responsive layouts.

## Design Direction

Use the Impeccable-approved product UI lane recorded in `PRODUCT.md`, `DESIGN.md`, and `docs/adr/0002-design-direction.md`.

The interface should feel calm, modern, professional, and task-led:

- strong blue left navigation
- paper-white reading surfaces
- clear module progress
- sparse use of the client illustration palette
- no marketing hero, no generic LMS chrome, no decorative clutter
- no nested cards
- no gradient text
- no ornamental blobs or bokeh

Concept references live in `assets/concepts/`.

## Content

Content source priority:

1. Live Xerte XML for template `2880`
2. Privately held client materials
3. Explicit ADRs

Keep content data typed and schema-checked. Do not bury course content in JSX when it can live in structured content files.

Do not commit original client documents, review comments or planning files. They
are retained in a private backup outside the repository; published course XML,
generated content and runtime assets remain tracked.

## Implementation Style

- Prefer small, named React components with clear ownership.
- Keep client-only browser APIs behind `"use client"` boundaries.
- Use shared helpers for progress calculation and local storage.
- Use shadcn components where they fit standard controls.
- Use lucide icons consistently for app chrome.
- Use client illustrations as assets, not random decoration.
- Keep visible text direct and plain. Avoid brochure copy.

## Testing

Expected checks before handoff:

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run test:e2e`
- `npm run build`

Playwright tests should cover the main learning flow, local progress persistence, glossary access, resources, quiz/self-reflection, and mobile navigation.

## Documentation

- ADRs live in `docs/adr/`.
- Keep docs focused on current guidance. Generated content reports live in
  `data/generated/`; release/dependency snapshots belong in ignored `build/`.
- Update docs when changing architecture, content source policy, state persistence, design direction, deployment assumptions, or testing strategy.
