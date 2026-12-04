# ADR 0004 AWS production hosting

Accepted. IPOF production runs at the root of the SST-generated CloudFront
hostname in AWS account `REDACTED_AWS_ACCOUNT_ID`. This supersedes the production
deployment target in ADR 0003. ADR 0003 continues to describe the optional
BHFT and stakeholder static package.

SST and OpenNext package the pre-rendered course, Next.js Lambda origin and
private S3 assets. CloudFront serves HTTPS and protects both origins with
origin access control. A CloudFront-scoped AWS WAF ACL uses the Core Rule Set
and a per-IP rate limit.

The course has no server-side learner accounts or tracking. Browser
progress and reflections are scoped to the site origin, including when a
later custom hostname takes over. Local development uses a personal SST stage
with the Next.js server on the developer's machine. Automated tests use local
builds and a short smoke suite runs against production after deployment.

Azure DevOps federates to a dedicated production role through AWS IAM OIDC.
The production release uses temporary credentials and checks the AWS account
before invoking SST.
