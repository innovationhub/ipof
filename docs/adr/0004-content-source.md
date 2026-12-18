# ADR 0004: Training content source

Status: Accepted

Use the pinned Xerte template 2880 XML as the primary training source. Privately
held client materials and explicit decisions supplement it; client documents,
review comments and schedules remain outside the public repository.

Retain the source XML, checksum baseline, source-component map and explicit
migration overrides alongside schema-checked generated course data. Generate
current verification reports in `data/generated/`. Content generation must work
without private client files or the retiring player.

Preserve training wording and module structure unless an explicit content
requirement changes them. See the content guide for regeneration and verification.
