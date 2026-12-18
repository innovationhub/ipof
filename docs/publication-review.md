# Public repository review — 18 December 2026

The review covered tracked files, main-branch history, Office source-document
text and metadata, GitHub branches/tags/releases/artifacts, and runtime media.

- Gitleaks v8.30.1 detected no credentials in the original history, the tracked
  file snapshot or the cleaned main history.
- Original client documents contained named review comments, staff email
  addresses, internal schedules and draft revisions. The client-materials
  folder is excluded from the current tree and all published main history.
- Historical local-agent artifacts and draft handover HTML are also excluded.
- Personal email addresses in commit metadata are replaced with a reserved,
  non-deliverable address; contributor names are retained.
- The published course XML, generated content and runtime assets are unchanged.
  Content parity and media verification pass.
- AWS account/resource identifiers, analytics measurement IDs and the public
  Sentry ingest DSN are configuration rather than authentication credentials.
  Original hosting instructions remain documented; forks should use their own
  hosting and contact details.

The complete original history and client materials are backed up privately
outside the checkout. Do not restore excluded files or merge old uncleaned
branches into the public history.

GitHub still served an old commit after the force-push. The original repository
is therefore retained as a private archive, with a clean replacement at the same
public address. The replacement publishes only cleaned main history.
