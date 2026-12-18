# ADR 0007: Public repository and reuse

## Status

Accepted

## Decision

Publish the GitHub repository with an MIT licence for original contributions
and retain third-party attribution in `NOTICE`. Provide a short `/reuse` page
linked from the shared footer. Recommend the existing static release workflow
for organisations that need their own copy without AWS infrastructure.

Exclude original client drafts, review comments, planning files and local agent
working artifacts from the public repository and its main-branch history. Keep
a private backup outside the checkout. Published Xerte XML, generated course
data, runtime media and the migration site map remain in the repository so
content generation and verification remain reproducible.

Replace personal email addresses in commit metadata with a non-deliverable
address while preserving contributor names.

GitHub retained old commit objects after the force-push. Retain the original
GitHub repository as a private archive and publish a clean repository at the
same `innovationhub/ipof` address, so excluded material cannot be retrieved
through old commit links. The replacement has a new repository ID; integrations
that select individual repositories may need reconnecting.

## Consequences

- Client source documents are consulted privately when needed; they must not be
  committed again. This changes their availability, not the content source priority.
- Both remotes receive the same cleaned main history. Contributors must start
  from the cleaned history to avoid restoring excluded files through old branches.
- Forks retain the licence and training credits, check third-party permissions,
  and replace organisation details and contact links before publication.
- Learner progress and reflections remain browser-local.
