# TokenGate customer pilot

Offer one private installation per startup with a customer-owned upstream account. The public demo should use a separate deployment, no upstream key, no customer data and MOCK_MODE=true.

## Provisioning

- Use separate Vercel projects and separate Redis databases per customer and environment. Never share production secrets with previews.
- Set TOKENGATE_API_KEY, the two Upstash credentials, provider key, HTTPS endpoint, two distinct chat models and all four USD prices per million tokens. Rotate the gateway key by replacing it and redeploying. Retire older deployments and restrict access to deployment URLs.
- The single gateway key grants inference and metrics access. Give it only to trusted operators or backend services. There are no individual accounts, roles, customer billing or tenant boundaries within a deployment.
- Set REQUESTS_PER_MINUTE and DAILY_REQUEST_LIMIT for the whole deployment. Defaults are 60 and 1000. Fixed windows reset on minute boundaries and UTC midnight. Valid calls including hits and provider failures consume quota. Metrics reads are outside these limits. Configure platform traffic protection and provider-side budgets separately. These quotas cannot guarantee a dollar cap.
- Set CACHE_ENABLED=false for sensitive traffic. Otherwise exact requests can reuse an answer across callers for one hour, even at nonzero temperature. Cache-Control: no-store skips both read and write. Disabling caching does not purge existing entries. Responses may contain user data. The last 1,000 successful requests retain metadata without prompts or answers. Redis logs have no time-based expiry. Agree on retention and deletion with the customer before using real data.
- Run npm ci, npm run build and npm test. In staging, verify invalid credentials return 401, repeat a synthetic prompt across instances, compare provider usage with the dashboard, and verify 429 behavior under a temporary low limit. Confirm Redis failure blocks live generation. Measure actual request latency at the client including network and telemetry writes.

## Acceptance

Use a representative, approved prompt set with expected outcomes. Run each prompt through strong and auto modes with cache bypassed. Blind-review both answers against the same rubric. Record pass rate, critical errors, provider charges, and p95 latency separately. Replay realistic duplicates with caching enabled as a separate experiment. Dashboard savings reprice the same tokens and do not measure quality. Export snapshots before the rolling window fills.

Agree on pass thresholds before rollout. If quality falls, force strong mode for affected workflows. If the gateway fails, revert the client base URL and credentials to the previous provider configuration. Keep credentials out of client bundles and reports.
