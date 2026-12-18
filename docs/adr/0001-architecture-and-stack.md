# ADR 0001: Application architecture

Status: Accepted

Use Next.js App Router, React, TypeScript, Tailwind CSS and shadcn/ui. Training
content lives in structured, schema-checked data rather than course JSX.
Browser APIs and learner state stay behind client-component boundaries.

Production uses SST/OpenNext on AWS. The same application supports a static
export for other hosts and iframe integration. Neither mode requires learner
accounts or server-side learner tracking. Progress and reflections remain in
browser local storage.

AWS account and domain resource identifiers are private deployment configuration,
loaded from ignored local files or environment variables and validated before use.

Use the Node.js test runner for unit tests and Playwright for learning-flow,
local-persistence, mobile and accessibility checks. Hosting policy and content
verification are part of the relevant build/release checks.
