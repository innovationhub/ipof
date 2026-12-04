# ADR 0005: IPOF custom domain on AWS

- Status: Accepted; implemented
- Date: 2026-12-04

## Context

The project owner approved `ipof.co.uk` as the toolkit's custom domain and
instructed registration through Amazon Route 53 in the AWS account accessed by
the `ipof` CLI profile. That account already hosts an SST-managed
`ipof/production` deployment behind CloudFront.

## Decision

Register `ipof.co.uk` for one year to Lancaster University, with Anthony
Humphreys as the domain contact, contact privacy enabled and automatic renewal
enabled. The registration and renewal price quoted by Route 53 on 2026-12-04
was US$9 per year, excluding any applicable tax. DNS hosting and application
hosting are billed separately.

Use the Route 53 public hosted zone created by registration. Point
`ipof.co.uk` and `www.ipof.co.uk` to the existing CloudFront distribution with
alias records. Use an Amazon Certificate Manager certificate in `us-east-1`,
validated through DNS, for both hostnames. Retain its validation records for
automatic certificate renewal. Keep CloudFront's HTTP-to-HTTPS redirect.

The custom domain attaches to the existing AWS deployment. This decision
updates the production hostname in ADR 0004 (AWS production hosting). The
optional BHFT and stakeholder static-export packages remain available.

## Consequences

- Learner progress and reflections remain browser-local and private.
- Browser storage is scoped to the origin. Progress recorded at the CloudFront
  hostname or the Lancaster hostname does not appear automatically at
  `ipof.co.uk`; `www.ipof.co.uk` also has separate browser storage.
- The SST deployment source must retain the domain configuration so future
  deployments preserve CloudFront aliases and the certificate.
- Operational resource identifiers, activation status and verification are
  recorded in [the domain runbook](../hosting/ipof-custom-domain.md).
