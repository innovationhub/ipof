# ADR 0004: Versioned local progress storage

- Status: Accepted

## Context

The toolkit has no learner accounts or server-side tracking. Progress, reflections and the
optional quiz result must survive a browser restart without leaving the learner's device.
The first implementation used `moderator-toolkit:v1:progress`, allowed several independent
React hooks to read and write the same record, and treated completion of every step as topic
completion. It did not handle disabled or failing browser storage.

## Decision

Use one client-side `CourseProgressProvider` as the owner of learner state and persist a
single JSON record under `ipof:moderator-toolkit:v1`.

The schema is:

```json
{
  "schemaVersion": 1,
  "toolkitVersion": "0.1.0",
  "completedStepIds": {
    "topic-1-overview": ["source step identifiers"]
  },
  "completedTopicIds": ["topic-1-overview"],
  "lastLocation": {
    "moduleSlug": "topic-1-overview",
    "stepId": "source step identifier"
  },
  "reflectionDrafts": {
    "module:step:prompt": "learner text"
  },
  "quizAttempt": {
    "score": 8.67,
    "total": 10,
    "completedAt": "ISO-8601 timestamp"
  }
}
```

The record contains no name, email address, account identifier or answer-level quiz data.

Each learning topic is complete only when every required step in that topic is complete. Legacy
topic completion endpoints remain supported where generated source content provides one, but
visiting an endpoint alone does not complete the topic. Reflection entry, media use, resource
downloads and quiz participation do not control topic completion. Step IDs remain available
for local orientation and progress display.

The provider:

- reads once and serialises writes from all consuming components;
- queues interactions that occur before storage hydration and replays them over loaded data;
- synchronises changes received through the browser `storage` event;
- migrates the legacy key, including its last module/step fields;
- infers completed topics when a legacy record contains a topic endpoint;
- safely replaces malformed or unsupported records with an empty current record;
- catches read, write and removal failures, retains in-memory state and exposes a
  non-blocking accessible explanation.

Resetting course progress clears step/topic completion, last location and the quiz result
only after confirmation. It deliberately retains reflection drafts. Reflection-specific
clear controls own deletion of private text.

## Consequences

- The course remains usable when local storage is blocked or quota-limited, but progress
  during that session cannot be guaranteed after navigation or browser closure.
- Updates in separate tabs use the latest complete record received from browser storage;
  simultaneous edits remain last-write-wins.
- A future schema change must increment the schema version and add an explicit migration or
  retain the current fail-safe reset behaviour.
- Changing the toolkit release identifier does not by itself invalidate compatible schema-1
  data; successful writes update `toolkitVersion` to the current release.
