# ADR 0003: Local learner state

Status: Accepted

A single client-side `CourseProgressProvider` owns learner state. Persist its
versioned record under `ipof:moderator-toolkit:v1` in browser local storage.
It contains completed steps/topics, the last location, reflection drafts and
an optional quiz result, with no learner account or identity.

The provider handles hydration, storage errors, tab updates and supported legacy
migration. A topic is complete only when all required steps are complete.
Resetting course progress retains reflection drafts; reflection controls own
their deletion. Storage failures leave the course usable with an accessible
explanation, though state may not survive a reload.

Schema changes require a version change and an explicit migration or safe reset.
Reflection content must not be sent to a server, analytics or diagnostics.
See `src/lib/progress.ts` for the schema and persistence helpers.
