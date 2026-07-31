# ADR 0004: Content Migration Source of Truth

## Status

Accepted

## Context

The repo includes local client materials and the live Xerte package exposes XML at `USER-FILES/2880-pilgrims-Nottingham/data.xml`. Some local files refer to an older Xerte template ID.

## Decision

Use the live Xerte XML for template `2880` as the first migration source, with local discovery files used for cross-checking, missing transcripts, scripts, image assets, resource directories, and client design context.

## Consequences

- The app reflects the current live training object first.
- Differences between local documents and live XML should be recorded before overriding live content.
- Content is normalized into typed data rather than copied as Xerte inline HTML.
