# ADR 0003: Local Progress and Reflection Data

## Status

Accepted

## Context

The brief explicitly says no login, but asks to store completed and started modules, including percentage progress. The original Xerte reflection pages tell learners their responses are not stored by the provider and can be downloaded by the learner.

## Decision

Use browser local storage for:

- Module progress.
- Completed step IDs.
- Last active module and step.
- Quiz attempts and score.
- Optional reflection drafts, clearly labelled as local-only.

Each reflection answer uses a stable key composed from the module slug, source step ID and
source prompt ID. The UI renders every generated prompt as a separately labelled multiline
field and reports automatic-save success or failure through a polite live region.

Provide:

- A reset progress control.
- A separately confirmed control for clearing one reflection answer or all reflection
  answers. Resetting course progress deliberately retains reflection text.
- A plain-text download which identifies the toolkit, topic, reflection and prompt without
  adding a learner identity.
- Plain privacy copy explaining that reflections stay in the current browser unless
  downloaded, and reminding learners not to enter identifiable information about others.

## Consequences

- Progress is convenient but not portable across browsers/devices.
- Clearing browser data clears progress.
- No sensitive reflection content is transmitted to a server.
- Learner-provided text is rendered in controlled form fields and exported as `text/plain`;
  it is never interpreted as HTML.
- If browser storage is unavailable, the reflection remains usable for the current page but
  an accessible status makes clear that the answer was not saved.
- The app must avoid language implying account-level storage or central records.
