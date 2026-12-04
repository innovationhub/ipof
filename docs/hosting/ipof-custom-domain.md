# IPOF custom domain

## AWS resources

| Setting | Value |
| --- | --- |
| AWS CLI profile | `ipof` |
| AWS account | `REDACTED_AWS_ACCOUNT_ID` |
| Application region | `eu-west-2` |
| Domain | `ipof.co.uk` |
| Additional hostname | `www.ipof.co.uk` |
| Legal registrant | Lancaster University |
| Registration | One year, automatic renewal enabled, contact privacy enabled |
| Quoted registration/renewal price | US$9 per year on 2026-12-04; tax and hosting billed separately |
| Registration operation | `b1ae5d57-2d35-45e4-ae4d-41def577f272` |
| Registration expiry | 2027-12-04 |
| Public hosted zone | `YOUR_HOSTED_ZONE_ID` |
| CloudFront distribution | `E7WTJXT6K4GRI` |
| CloudFront hostname | `d1w2q5fhc35lor.cloudfront.net` |
| ACM certificate region | `us-east-1` |
| ACM certificate ARN | `YOUR_ACM_CERTIFICATE_ARN` |
| SST app/stage | `ipof` / `production` |

## Activation status

Registration completed successfully on 2026-12-04. Contact verification is
complete, automatic renewal and contact privacy are enabled, and the domain
has `clientTransferProhibited` status. The registrar's four nameservers match
the public hosted zone's delegation set.

Both ACM CNAME validation records are active and the certificate is issued.
SST production deployed successfully on 2026-12-04, with `siteUrl` set to
`https://ipof.co.uk`. CloudFront reports `Deployed`, both domain aliases are
configured, and the public IPv4/IPv6 alias records are active.

Nominet's registry reports the Route 53 nameservers. Some recursive resolvers
still retain Gandi's initial delegation until its cached TTL expires
(approximately three hours observed during activation). The local resolver
was still returning that initial delegation during verification.

## Operations

Route 53 Domains and CloudFront certificates use `us-east-1`, even though the
application's regional resources use London (`eu-west-2`).

```sh
aws sso login --profile ipof

aws route53domains get-operation-detail \
  --operation-id b1ae5d57-2d35-45e4-ae4d-41def577f272 \
  --region us-east-1 --profile ipof

aws route53domains get-domain-detail \
  --domain-name ipof.co.uk --region us-east-1 --profile ipof

aws route53 list-hosted-zones-by-name \
  --dns-name ipof.co.uk --profile ipof

aws acm describe-certificate \
  --certificate-arn YOUR_ACM_CERTIFICATE_ARN \
  --region us-east-1 --profile ipof

aws cloudfront get-distribution \
  --id E7WTJXT6K4GRI --profile ipof
```

Keep the ACM CNAME validation records in the authoritative hosted zone. ACM
uses them to renew the certificate automatically. Keep the registrar
nameservers aligned with that zone.

The domain contact receives any verification email required by the registrar.
Complete that verification if requested. Full registrant contact records and
registration request files are not stored in this repository.

## Deployment source

The `Toolkit` component in [sst.config.ts](../../sst.config.ts) configures the
custom domain only for the production stage. SST manages its CloudFront
aliases and the A/AAAA records for both hostnames. IPv6 is enabled on
CloudFront, and the DNS records disable target health evaluation as required
for CloudFront aliases.

The registrar-created hosted zone, registration and existing ACM certificate
remain outside SST's resource lifecycle. Keep the CNAME validation records
when changing deployment state or rolling back application releases.

SST rejects direct requests to the generated CloudFront hostname when a custom
domain is configured. Use the custom domain for learner links and smoke tests;
the generated hostname remains the DNS alias target.

The retained [federation stack](../../infra/azure-federation.yml) grants its former release role
DNS read access to this zone, A/AAAA changes only for `ipof.co.uk` and
`www.ipof.co.uk`, and access to DNS change status. It grants no domain
registration or certificate-validation record changes.

Deploy locally with `AWS_PROFILE=ipof IPOF_GA4_ENABLED=1 pnpm run deploy --stage production`.
SST's `siteUrl` output is `https://ipof.co.uk`. Run
`IPOF_DEPLOYED_URL=https://ipof.co.uk pnpm test:deployed` after release.
The owner removed the Azure deployment pipeline on 4 December 2026.

## Live verification

Verify registration success, registrar nameservers, authoritative DNS,
certificate issuance, CloudFront deployment status and HTTPS responses for
both hostnames. Check a nested learning route, glossary, resources and media,
as well as the homepage. Check that HTTP redirects to HTTPS.

Completed on 2026-12-04:

- Registration succeeded; contact verification, privacy, auto-renewal and
  transfer lock confirmed.
- Registry nameservers match the registered Route 53 zone. Authoritative
  IPv4/IPv6 answers and both certificate validation records confirmed.
- Valid HTTPS and HTTP 301 redirects verified for both hostnames. Home,
  learning, glossary, resources and quiz pages returned 200.
- Both deployed browser smoke tests passed on `ipof.co.uk`, covering
  hydration, strict CSP, deep links, video ranges, captions and PDF downloads.
  A temporary process-only DNS override used an authoritative CloudFront
  address while the local cache settled; TLS verification stayed enabled.
- Lint completed with eight existing warnings; application and infrastructure
  type checks, all 108 unit tests, Next.js build and OpenNext deployment passed.
- Learner browser checks passed 92 cases across the full suite and targeted
  reruns, with four expected skips. Text and media assertions target the
  rendered main area to exclude React's hidden streaming buffers. The consent
  checks were repeated after the Google initialization correction and passed
  on desktop and mobile.
- The federation stack update completed. IAM simulation allowed the apex A
  alias update and denied certificate CNAME changes and other subdomains.

Use `https://ipof.co.uk` consistently when sharing the toolkit. Browser-local
progress is scoped to the origin and does not migrate from previous hostnames.
