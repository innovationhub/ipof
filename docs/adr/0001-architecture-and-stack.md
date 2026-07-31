# ADR 0001: Architecture and Stack

## Status

Accepted

## Context

The toolkit is moving from Xerte to a Berkshire NHS-hosted web platform. The brief requires Next.js, Tailwind CSS, and shadcn/ui. The app must not require login, but should persist module progress locally.

## Decision

Use:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui components
- Local storage for learner progress and optional reflection drafts
- Structured content data with schema validation
- Playwright for e2e and visual smoke tests

## Consequences

- The app can be hosted as a standard Next.js project.
- Local progress is device/browser-specific.
- No server infrastructure is needed for learner identity or tracking.
- Client-only state must be isolated behind client components.
- Content migration needs validation because the original Xerte content is not naturally typed.
