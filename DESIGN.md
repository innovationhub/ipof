# Design Context

## Design Register

Product UI. The design serves learning, navigation, and reflection.

## Scene Sentence

A forum moderator works through a 15-minute learning module on a laptop between other responsibilities, needing calm focus, clear progress, and accessible reading without the interface becoming theatrical.

## Visual Direction

Use a professional learning workspace:

- A strong NHS blue left rail anchors navigation.
- Main content sits on a paper-white/tinted neutral surface.
- Module rows and reader panels use quiet borders, not heavy card stacks.
- Illustration motifs from the supplied Grace Images library add warmth, but only where they support orientation or completion.
- Status and progress are obvious, consistent, and restrained.

## Concept References

- `assets/concepts/palette-board.png`
- `assets/concepts/dashboard-concept.png`
- `assets/concepts/module-reader-concept.png`

These are north-star references. Do not rasterize the UI. Recreate the structure and visual intent with semantic components.

## Client Design System Proposal

The client-facing design language, tokens, component rules, responsive behaviour and accessibility conventions are documented in:

- [`docs/design-system/moderator-toolkit-design-system-proposal.html`](docs/design-system/moderator-toolkit-design-system-proposal.html)

Use this document for visual sign-off. It includes an interactive primary-colour control so the structural NHS blue and illustration-derived accent options can be reviewed in context.

## Palette

Primary palette from Xerte and supplied illustration assets:

- NHS blue: `#005EB8`, primary action and active navigation
- Deep NHS blue: `#004B93`, strong boundaries and emphasis
- Cyan: `#00AFCF`, topic identity and illustration accents
- Coral: `#DD5A38`, caution and topic identity
- Amber: `#F0C06E`, review and reflective prompts
- Green: `#1A4B24`, completion and safety
- Lavender: `#656FB4`, glossary and optional/supporting state

Neutrals:

- Page: `#F6F8F5`
- Surface: `#FFFFFF`
- Border: `#D9E1DD`
- Muted text: `#52636E`
- Primary text: `#18252F`

Use OKLCH/CSS variables in Tailwind where practical. Keep saturated colour under control; colour should communicate state or module identity, not shout because it found a microphone.

## Typography

Use a system sans stack tuned for NHS-style product UI. Do not fetch external fonts for the static training app.

Scale:

- H1: 2rem, 2.5rem line-height, 700
- H2: 1.5rem, 2rem line-height, 650
- H3: 1.125rem, 1.5rem line-height, 650
- Body: 1rem, 1.6 line-height
- UI: 0.875rem to 1rem, deliberate weights
- Caption: 0.75rem to 0.875rem

Keep prose measure around 65 to 75 characters.

## Layout

Desktop:

- Persistent primary sidebar.
- Dashboard main content plus a utility column.
- Module reader uses primary sidebar, step rail, reading column, and contextual reflection/glossary panel from 1280px upward, including 1280px, 1366px and 1440px laptop widths.
- Sticky previous/next controls on module pages.

Mobile:

- Sidebar becomes a sheet/drawer.
- Below 1280px, the step rail collapses into a module progress control.
- Reflection appears inline after the relevant prompt or in an accessible sheet.

## Components

Use shadcn/ui for:

- Button
- Progress
- Badge
- Card, only for module tiles and bounded utility panels
- Accordion
- Sheet
- Dialog
- ScrollArea
- Separator
- Textarea
- RadioGroup
- Alert

Use lucide icons for app chrome. Use supplied SVG illustrations for topic identity and completion moments.

## Motion

Motion is state feedback only:

- 150 to 220ms transitions
- no page-load choreography
- respect `prefers-reduced-motion`
- do not animate layout properties

## Accessibility Rules

- Every route has one clear H1.
- Keyboard navigation must reach all controls.
- Focus states must be visible.
- Images need useful alt text or empty alt when decorative.
- Media needs transcripts/captions.
- Text contrast targets WCAG AA.
- Local-only storage behaviour must be explained in plain language.
