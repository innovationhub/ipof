# AWS hosting and release

| Setting | Value |
| --- | --- |
| AWS account | `REDACTED_AWS_ACCOUNT_ID` |
| CLI profile and region | `ipof`, `eu-west-2` |
| CloudFront WAF region | `us-east-1` |
| SST production stage | `production` |
| Azure DevOps project and environment | `ilancaster/UGA`, `IPOF` |
| Azure AWS service connection | `aws-ipof-production` |
| Site path | `/` on the CloudFront HTTPS hostname |

## Local development

Run `AWS_PROFILE=ipof pnpm dev --stage dev-yourname`. The wrapper checks
the target account before SST can bootstrap. The personal stage runs Next.js
locally and uses SST bootstrap resources in the workload account. Run
`pnpm dev:next` for credential-free local development.

## One-time federation setup

1. Verify the administrative session with
   `aws --profile ipof --region eu-west-2 sts get-caller-identity`. The account
   must be `REDACTED_AWS_ACCOUNT_ID`.
2. Run a personal-stage `pnpm dev` as above to bootstrap SST in
   `eu-west-2`, then stop the local dev process. Read the state and asset bucket
   names from the `/sst/bootstrap` Systems Manager parameter in that region.
3. In the UGA project, create an **AWS** service connection named
   `aws-ipof-production`. Enable **Use OIDC** and enter
   `arn:aws:iam::REDACTED_AWS_ACCOUNT_ID:role/ipof-azure-production-deploy` as the
   role ARN. Scope pipeline permissions to the IPOF release pipeline.
4. Get the organisation GUID from the AWS Toolkit OIDC issuer and confirm the
   subject is `sc://ilancaster/UGA/aws-ipof-production`. Use the IAM list of
   identity providers to check for the exact issuer in the workload account.
   The AWS Toolkit documents how to capture the claims on the first run.
   [Azure DevOps OIDC federation](https://aws.amazon.com/blogs/modernizing-with-aws/how-to-federate-into-aws-from-azure-devops-using-openid-connect/)
5. Deploy the [federation stack](../../infra/azure-federation.yml) before the
   first production deploy. It creates the deployment role and the permissions
   boundary SST attaches to production runtime roles. Set `CreateProvider=false` on first stack
   creation if an independently managed provider for that issuer already exists
   and its audience includes `api://AzureADTokenExchange`.

   ```sh
   test "$(aws --profile ipof --region eu-west-2 sts get-caller-identity --query Account --output text)" = REDACTED_AWS_ACCOUNT_ID &&
     aws --profile ipof --region eu-west-2 cloudformation deploy \
       --stack-name ipof-azure-federation \
       --template-file infra/azure-federation.yml \
       --capabilities CAPABILITY_NAMED_IAM \
       --parameter-overrides "AzureDevOpsOrganizationId=$ADO_ORG_ID" \
         "StateBucketName=$SST_STATE_BUCKET" "AssetBucketName=$SST_ASSET_BUCKET"
   ```

6. Set Azure Repos **Build validation** on `main` for the IPOF pipeline. In
   Azure DevOps, allow the service connection for the IPOF pipeline only and
   configure branch control to allow protected `refs/heads/main`. Use the
   `IPOF` environment's exclusive lock to serialise releases.
7. Run the pipeline for `main` and confirm the AWS Toolkit assumes the
   expected role. The SST wrapper independently checks the account. The deploy
   step logs the public URL and runs smoke tests against it.

## First release and rollback

For a first deployment before sharing the URL, an authorised operator can
use `IPOF_WAF_COUNT_ONLY=1 AWS_PROFILE=ipof pnpm run deploy --stage production`
to check WAF matches in its CloudWatch log group. Deploy again with the default
blocking policy and use the CloudFront URL from `.sst/outputs.json` to run
`IPOF_DEPLOYED_URL=https://d….cloudfront.net pnpm test:deployed`.

For rollback, redeploy the last known-good revision to the same production
stage through the production release workflow or from an authorised
checkout with `AWS_PROFILE=ipof pnpm run deploy --stage production`. Wait for
invalidation and run the same smoke tests. Keep the CloudFront distribution
and its hostname to preserve data already saved by browsers at that origin.

The OpenNext package includes per-route CSP hashes generated from Next.js
HTML. The Lambda sends the policy for HTML responses. CloudFront hosts the
app at the origin root, and the separate BHFT export produces its own
subpath and iframe CSP. Set approved production analytics configuration
as build-time deployment variables if analytics is enabled.
