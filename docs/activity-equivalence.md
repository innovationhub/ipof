# Learning Activity Equivalence

This register records how each interactive component in the pinned template 2880 source is
delivered without depending on the retiring course player. It complements the generated
content parity checklist: the checklist records disposition, while this document records the
learner-facing functional equivalent.

## Inventory

| Source type | Count | Replacement | Accessibility contract | Evidence |
| --- | ---: | --- | --- | --- |
| Expandable list | 12 | Semantic accordion with all source headings and content | Native buttons expose expanded state; Enter and Space operate each section; content remains in document order | `src/components/step-renderer.tsx`; `src/content/course.test.ts`; `tests/e2e/toolkit.spec.ts` |
| Slide/tab navigator | 5 | Sequential semantic accordion | No position, gesture, hover or colour dependency; every slide is reachable as a labelled section | `src/components/step-renderer.tsx`; `data/runtime-asset-policy.json`; `tests/e2e/toolkit.spec.ts` |
| Annotated diagram | 1 | Local image with responsive full-size view plus a three-step text explorer in the learning tools column | Descriptive image name, keyboard-operable category buttons, selected-word definitions, and a complete screen-reader text alternative | `src/components/learning-activity.tsx`; `src/content/emotions-wheel.ts`; `public/course-assets/emotions-wheel.png`; `tests/e2e/toolkit.spec.ts` |
| Opinion scale | 1 | Labelled radio group with explicit follow-up action | Keyboard arrow-key selection; no right or wrong state; revealed prompt receives focus and is announced | `src/components/learning-activity.tsx`; `src/components/learning-activity.test.tsx`; `tests/e2e/toolkit.spec.ts` |
| Multiple-choice question | 9 | Full question interaction on `/quiz` | Labelled single/multiple choices, explicit check action, focused status feedback and retry | `src/components/final-quiz.tsx`; `src/lib/final-quiz.ts`; `tests/e2e/toolkit.spec.ts` |
| Text matching question | 1 | Three labelled select controls on `/quiz` | No drag dependency; three-attempt feedback and correct-answer reveal | `src/components/final-quiz.tsx`; `src/lib/final-quiz.ts`; `tests/e2e/toolkit.spec.ts` |

## Content handling

- The generator stores legacy annotated-diagram reveals and opinion options as typed,
  schema-checked content. The emotions wheel explorer adds a typed local hierarchy for the
  full wheel vocabulary and definitions.
- The emotions-wheel image is packaged locally. Runtime delivery does not call the retiring
  host.
- Source wording that described slides “on the right” is replaced through the governed runtime
  content policy. The replacement wording is marked pending content-owner review.
- Final-question module steps link to the single complete quiz route so learner answers,
  feedback and the overall result are not split across duplicate implementations.

## Verification

Unit tests lock the exact source counts and required data for each activity family. Playwright
tests exercise accordion and sequential-slide controls, all diagram definitions, keyboard-only
opinion selection, focus management, quiz routing, desktop/mobile layouts and axe checks.
