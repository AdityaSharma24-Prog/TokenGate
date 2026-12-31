# TokenGate

[Project map and feature directory](docs/PROJECT.md) · [Deployment checklist](docs/PILOT.md)

Self-hosted, non-streaming chat completions router. Requires Node 22+ and npm.

## Access and deployment

The homepage includes an interactive cost scenario. Use /signup to create a single-user workspace, /login to return, /compare to run two uncached completions, and /dashboard to review successful requests. Anonymous mock traffic shares a demo namespace. Bearer requests use the deployment namespace and do not appear in individual account dashboards.

Local unlocked mock accounts are temporary when Redis is absent. Hosted Vercel accounts and private signups require Upstash. Private registration requires WORKSPACE_INVITE (a separate random value of at least 32 characters). Share this only with trusted operators. Invitations grant access to the shared deployment provider and quotas. Changing the invite does not revoke registered users. Session cookies expire after eight hours. Use HTTPS and separate Redis databases per environment. Login attempts are capped deployment-wide with Redis. No email verification, password recovery, managed membership, or account deletion flow is provided yet. Do not open paid access to untrusted users.

## Local demo

Run `npm ci` and `npm run dev`. Open http://localhost:3000, /playground or /dashboard. No secrets required. Repeated Query sends the same prompt twice and displays the second result. Mock responses are canned and token counts are estimated.

## Vercel

1. Push the project including package-lock.json to a Git repository and import it into Vercel as a Next.js project. Use the repository root and the default build settings.
2. Set MOCK_MODE=true for a public demo. Optionally set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for shared cache and metrics. Deploy.
3. For a private deployment, create a separate TOKENGATE_API_KEY using a password manager (32+ random characters). Configure a dedicated Upstash database, OPENAI_API_KEY and MOCK_MODE=false. Redeploy. Use the gateway key in the workspace or send Authorization: Bearer <gateway key>. Keep the upstream credential server-side. See [pilot checklist](docs/PILOT.md).

Copy .env.example to .env.local for local overrides. A missing key always forces simulation. OPENAI_BASE_URL should include the API version. Set the four *_USD variables in .env.example to the corresponding input and output prices per million tokens. The included USD rates are illustrative.

## API

Point an OpenAI client at /api/v1 with a dummy client key for the demo. The router selects the upstream model regardless of the model alias. Send text messages and optional temperature (0–2) and router_mode (auto, cheap, strong).

```sh
curl http://localhost:3000/api/v1/chat/completions -i \
  -H 'Content-Type: application/json' \
  -d '{"model":"tokengate","messages":[{"role":"user","content":"What is an API?"}],"router_mode":"auto"}'
```

Inspect X-TokenGate-* headers for model, reason, cache, costs and latency. Streaming, tools and multimodal inputs are outside this subset.

## Measurement and storage

GET /api/metrics summarizes up to 1,000 successful requests and includes the latest 20 without prompt text. Latency includes routing, cache and generation through cache write. Baseline reprices the same token counts at strong rates. Cache hits cost zero and all their savings count toward cache. Savings exclude hosting and storage. Validate quality and the 30–50% savings target on your own workload.

Responses are cached for one hour by model, messages, temperature, provider URL and simulation mode. Use a dedicated Redis database per deployment. Local fallback holds 256 cache entries and a bounded log per warm process. Cold starts reset memory and separate functions may see different metrics. Redis outage fallback data is not synchronized back.

Run `npm run build` then `npm start` for production. Run `npm test` after the build for isolated public, private, and missing-Redis checks. The /docs page contains a Node.js integration example.
