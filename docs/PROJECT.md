# TokenGate project map

Next.js removes parenthesized folder names from URLs. Start at / for the public site, /login or /signup for accounts and /dashboard for the console.

## Application shell

Under src/app, layout.tsx resolves the session and gateway configuration. shell.tsx selects public or workspace navigation. workspace.tsx handles gateway access. globals.css and icon.svg define shared presentation. robots.ts excludes account and console routes from crawling. sitemap.ts lists public pages. Crawler rules do not enforce access control.

## Public site and accounts

- (public)/page.tsx contains the landing page, navigation and footer. landing.css, motion.css and upgrade.css style that experience.
- (public)/core.tsx, shared src/app/renderer.ts and scene.tsx drive the interactive hero. route-map.tsx and trace.tsx visualize routing.
- (public)/experience.tsx, preview.tsx, showcase.tsx, labs.tsx and snippets.ts support demos, comparisons, estimates and integration examples.
- (public)/docs/page.tsx provides API documentation. (public)/[guide]/page.tsx serves the public guides.
- (account)/login/page.tsx implements both authentication forms. (account)/signup/page.tsx reuses the form.

## Workspace directory

Each URL below maps to a page.tsx inside its section folder. View modules live under src/app/console.

### Workspace

src/app/(workspace)

| Feature | URL | View |
|---|---|---|
| Overview | /dashboard | monitor.tsx |
| Setup | /onboarding | monitor.tsx |
| Settings | /settings | monitor.tsx |

### Prompt studio

src/app/(prompt-studio)

| Feature | URL | View |
|---|---|---|
| Playground | /playground | studio.tsx |
| Compare | /compare | studio.tsx |
| Evaluations | /evaluations | studio.tsx |
| Prompt library | /prompts | studio.tsx |
| Sessions | /sessions | studio.tsx |

### Monitoring

src/app/(monitoring)

| Feature | URL | View |
|---|---|---|
| Live traffic | /traffic | pulse.tsx |
| Request logs | /logs | monitor.tsx |
| Traces | /traces | pulse.tsx |
| Alerts | /alerts | monitor.tsx |
| Activity | /activity | monitor.tsx |
| System status | /status | monitor.tsx |

### Analytics

src/app/(analytics)

| Feature | URL | View |
|---|---|---|
| Analytics | /analytics | monitor.tsx |
| Usage | /usage | pulse.tsx |
| Costs | /costs | monitor.tsx |
| Reports | /reports | monitor.tsx |
| Insights | /assistant | pulse.tsx |

### Gateway

src/app/(gateway)

| Feature | URL | View |
|---|---|---|
| Routing | /routing | studio.tsx |
| Cache | /cache | monitor.tsx |
| Models | /models | monitor.tsx |
| Providers | /providers | monitor.tsx |
| API keys | /keys | keys.tsx |
| Integrations | /integrations | monitor.tsx |

### Resources

src/app/(resources)

| Feature | URL | View |
|---|---|---|
| Help center | /help | guides.tsx |
| What’s new | /changelog | guides.tsx |

## Shared console modules

- sections.json defines workspace grouping and order. frame.tsx supplies icons, names, preferences, search, polling and navigation.
- signal.tsx supplies dashboard controls, synthetic data and projections. instruments.tsx contains the engine, inspector and metric graphics. flow.tsx visualizes routing.
- studio-tools.tsx supports the prompt library and code samples. policy.tsx manages routing rules and versions.
- console.css, v2.css, v3.css and workspace.css load in that order. Keep workspace selectors scoped to .tg.

## API and services

Each API path maps to src/app/api followed by its path and route.ts. Service files are under src/lib.

| Path | Responsibility | Supporting files |
|---|---|---|
| /api/account | Authentication and session lifecycle | accounts.ts, access.ts |
| /api/keys | Personal gateway credentials | personal.ts |
| /api/library | Saved messages | accounts.ts |
| /api/policy | Routing rules and history | policy.ts, versions.ts |
| /api/v1/chat/completions | Gateway requests and streaming | classify.ts, router.ts, pricing.ts, cache.ts, adjacent stream.ts |
| /api/metrics | Retained request metrics | telemetry.ts, pricing.ts |

config.ts supplies runtime configuration. See .env.example for deployment variables.

## Development and release

- README.md covers installation. docs/PILOT.md covers deployment checks. AGENTS.md records local development instructions. Open TokenGate.cmd launches the Windows mock preview.
- package.json and package-lock.json manage scripts and dependencies. next.config.ts, tsconfig.json and postcss.config.mjs configure builds. .gitignore lists local exclusions.
- Next.js and TypeScript maintain next-env.d.ts, .next and tsconfig.tsbuildinfo. npm manages node_modules.
- .github/workflows/check.yml runs the build and tests. Run npm run build followed by npm test locally. tests/structure.mjs checks the directory, tests/verify.mjs exercises deployment modes and accounts, tests/smoke.mjs checks public behavior and tests/verify-stream.mjs verifies streaming against a local fixture.

When adding a workspace page, add the slug to sections.json, its label and icon to the frame catalog, and its page under the matching group. Update this directory and rerun both checks.
