# ADR 0002: Impeccable Design Direction

## Status

Accepted

## Context

The client wants the content preserved but moved into a more professional interface. They also want the supplied illustration bank and colour scheme retained. The existing Xerte interface is functional but visually dated and page-by-page.

## Decision

Adopt a clean product UI direction:

- Cyan persistent sidebar for orientation, with dark ink text for accessible contrast.
- Paper-white main reading surfaces.
- Module dashboard with clear status and percentage progress.
- Module reader with step rail, focused content, reflection panel, and sticky previous/next navigation.
- Glossary and resources available from the side menu.
- Sparse illustration use based on the supplied Grace Images palette.
- Accessible, restrained typography using Inter.
- Deep cyan for link text, focus indicators and boundaries where bright cyan does not provide
  enough contrast against white.

Concept references:

- `assets/concepts/palette-board.png`
- `assets/concepts/dashboard-concept.png`
- `assets/concepts/module-reader-concept.png`

## Consequences

- The app should feel like a focused learning tool, not a marketing site.
- Cards are used only where they provide useful action boundaries.
- Decorative excess is treated as a defect.
- Visual QA compares implementation against the selected concepts and `DESIGN.md`.
