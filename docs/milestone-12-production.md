# Milestone 12 — Production Readiness

**Status:** Provider configurations are in the repository for Vercel (student/admin) and Railway (API). Local frozen-lockfile install, app builds, typechecks, and unit tests pass. Deployment still requires connecting provider accounts, setting secret values and production Clerk settings, and completing launch security/privacy work.

## Hosting topology and service settings

| Service | Root/build directory | Build command | Start command | Port |
|---|---|---|---|---|
| API (Railway) | Repository root (`/`) | `pnpm db:generate && pnpm --filter @visora/api build` | `pnpm --filter @visora/api start` | Railway `PORT` (fallback 3001) |
| Student web (Vercel) | `apps/web` | `pnpm build` | Vercel-managed Next.js | Vercel-managed |
| Admin web (Vercel) | `apps/admin` | `pnpm build` | Vercel-managed Next.js | Vercel-managed |
| Migration job | Repository root | Install dependencies and generate Prisma Client | `pnpm release:migrate` | One-off job; no public port |

For each Vercel project, set its Root Directory to the corresponding app and enable **Include source files outside of the Root Directory** because both apps need the root pnpm workspace and `packages/shared`. Keep each app's `vercel.json` install/build commands. For Railway, set the API service Root Directory to `/` (workspace root) and Railway Config File path to `/apps/api/railway.json`. That config builds the API, runs Prisma migrations as a pre-deploy step, starts the compiled API, and probes `/health`. The API start script runs compiled `dist/main.js`; Prisma CLI is a production dependency for Railway's migration command.

Provider domains can be used initially. After deployment, set Railway `WEB_ORIGINS` to the exact HTTPS Vercel student/admin domains, and set both Vercel projects' `NEXT_PUBLIC_API_URL` to the Railway API HTTPS domain. Redeploy after changing variables: Next.js embeds public variables at build time. For custom domains later, update API CORS, both API URLs, and Clerk allowed domains/redirect URLs together.

Production build validation from the repo root:

```powershell
pnpm install --frozen-lockfile
pnpm release:build
pnpm typecheck
pnpm test
```

`pnpm release:build` generates Prisma Client and builds all apps. Railway's API config invokes `pnpm release:migrate` before deploying each API release; do not also run migrations manually or on each app startup.

## Delivered

- Production environment validation in the NestJS API.
- HTTPS-only production CORS origin validation.
- Security headers in student and admin Next.js applications.
- API database health/readiness endpoint.
- Migration deployment scripts.
- Combined database-deploy and application-build release command.
- Explicit environment template for database, Clerk, API, AI, and admin bootstrap secrets.
- Existing migration history for every implemented milestone.

## Environment

Required production API variables:

```dotenv
NODE_ENV="production"
DATABASE_URL="postgresql://..."
CLERK_SECRET_KEY="..."
WEB_ORIGINS="https://student.example.com,https://admin.example.com"
NEXT_PUBLIC_API_URL="https://api.example.com"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="..."
```

Optional provider variables:

```dotenv
AI_API_URL="https://generativelanguage.googleapis.com/v1beta/openai"
AI_API_KEY="..."
AI_MODEL="gemini-3.5-flash"
ADMIN_BOOTSTRAP_SECRET="one-time-random-secret"
```

Never expose `CLERK_SECRET_KEY`, `DATABASE_URL`, `AI_API_KEY`, or `ADMIN_BOOTSTRAP_SECRET` through `NEXT_PUBLIC_*` variables.

Configure variables on the service that needs them (and set `NEXT_PUBLIC_*` at build time because Next.js embeds public values into client bundles):

- **API:** `NODE_ENV=production`, `PORT` (provided by host), `DATABASE_URL`, `CLERK_SECRET_KEY`, `WEB_ORIGINS`, and optionally `AI_API_URL`, `AI_API_KEY`, `AI_MODEL`, and the one-time `ADMIN_BOOTSTRAP_SECRET`.
- **Student web:** production `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and the four Clerk route/redirect variables in `.env.example`.
- **Admin web:** production `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, and `CLERK_SECRET_KEY`.
- **Migration job:** `DATABASE_URL` with permission/connectivity to apply schema migrations. Prefer a direct/non-pooled connection if required by the database provider.

Use the production Clerk instance (keys, allowed origins, redirect URLs) and exact HTTPS domain origins. `WEB_ORIGINS` is a comma-separated list such as `https://student.example.com,https://admin.example.com`, with no paths or trailing slashes. The API's public URL must be reachable over HTTPS from both browsers. Never copy local `.env` files into a deployment or commit them; use the provider's encrypted secret manager.

For Neon, create a dedicated production project/branch and copy its TLS-enabled connection string from the Console. Use the pooled endpoint (`-pooler` in the hostname) for Railway API traffic and verify Prisma `migrate deploy` works with the URL selected for migrations. This app currently configures one `DATABASE_URL` for the API and Prisma CLI. Restrict production credentials and configure restore/backup retention.

## Database and migrations

Generate locally:

```powershell
pnpm db:generate
```

Apply pending migrations to the production database:

```powershell
pnpm db:deploy
```

Railway's API service runs `pnpm release:migrate` as a pre-deploy command after the image is built and before traffic switches. Confirm this command has `DATABASE_URL` and Prisma CLI access; it runs once per API deploy. Confirm a restorable Neon backup/branch before first launch and rehearse the provider's restore/rollback procedure.

The migration `20261129150000_seed_system_roles` idempotently creates required system roles. Do not run `pnpm db:seed` in production: it adds development starter university/program data. After the first user signs up and their Visora user is provisioned, use the protected admin bootstrap flow once, then remove `ADMIN_BOOTSTRAP_SECRET` from Railway.

## Storage

Direct PDF submission is implemented through private S3-compatible object storage. The API validates PDF MIME/signature, limits files to 20 MB, stores object key and metadata in Prisma, and returns short-lived signed read URLs only to enrolled users for approved materials (administrators can review pending files). Configure these API variables in Railway: `MATERIALS_STORAGE_BUCKET`, `MATERIALS_STORAGE_REGION`, and `MATERIALS_STORAGE_ACCESS_KEY_ID` / `MATERIALS_STORAGE_SECRET_ACCESS_KEY`; set `MATERIALS_STORAGE_ENDPOINT` for S3-compatible providers that need a custom endpoint, and `MATERIALS_STORAGE_SSE=true` if the provider supports S3 AES256 server-side encryption.

Current limits:

- PDF upload requires configuring an S3-compatible bucket and credentials; it will return a service-unavailable message until configured.
- Uploads are stored privately; do not make the bucket public. Signed read URLs expire after one hour.
- Antivirus/malware scanning is not implemented. Add scanning/quarantine and object lifecycle/deletion rules before accepting untrusted public submissions at scale.
- External material links remain supported alongside direct PDF attachments.

## Observability

Recommended production signals:

- Structured API request logs.
- Health endpoint monitoring.
- Database latency and connection pool metrics.
- AI provider status and latency.
- Material moderation and report queue counts.
- Error grouping and release correlation.

The current `/health` endpoint reports process and database status. It does not replace vendor tracing or metrics.

## Analytics

Track only privacy-approved product events, for example:

- Onboarding completion.
- Learning material view/save.
- Practice attempt start/completion.
- AI conversation start/failure.
- Community post/comment/report actions.
- Admin moderation actions.

Do not log API secrets, AI prompts containing sensitive information, invitation tokens, or full authentication tokens.

## Security review

Before production:

- Rotate any credentials previously exposed in local files or chat.
- Remove `ADMIN_BOOTSTRAP_SECRET` after first super-admin bootstrap.
- Verify all `/admin` routes use `AdminAuthGuard`.
- Verify invitation tokens are never stored in plaintext.
- Ensure users cannot elevate roles except through the invitation/role workflow.
- Enable database TLS and network restrictions.
- Add rate limiting to authentication, AI, report, and upload endpoints.
- Enable Clerk production instance configuration and production redirect URLs.
- Configure CSP, HSTS, and provider-specific security headers at the deployed domain.
- Review CORS against exact production origins.
- Keep secrets in the deployment platform secret manager.
- Use separate production credentials; enable PostgreSQL TLS, least-privilege access, automated backups, and network allowlisting where supported.
- Confirm local `.env` files and build outputs are ignored by Git; inspect the commit diff for secrets before pushing.
- Set explicit resource limits, request/body size limits, and platform timeouts; confirm AI requests fit the selected provider's limits.
- Publish privacy/terms, data deletion and retention policies, and confirm Clerk/AI provider data-processing settings before inviting real users.

## Release command

```powershell
pnpm release:build
pnpm release:migrate
```

Use `release:build` locally/CI for validation. Railway runs `release:migrate` in its configured pre-deploy step; do not make each server start run migrations.

## Hosting and deployment: Vercel + Railway + Neon

1. **Create Neon production database:** Create the project and production branch, enable backup/restore retention, and retrieve the TLS-enabled connection string. Keep it private.
2. **Create Railway API service:** Create a Railway project and connect this GitHub repository. Set the service Root Directory to `/`, and Railway Config File to `/apps/api/railway.json`. Configure `NODE_ENV=production`, `CLERK_SECRET_KEY`, `DATABASE_URL`, and a temporary strong `ADMIN_BOOTSTRAP_SECRET`. Generate an HTTPS public domain.
3. **Create the Vercel student project:** Import the same GitHub repo. Set Root Directory to `apps/web`, enable **Include source files outside of the Root Directory**, and use the repository's Vercel config. Add the production Clerk keys/routes and set `NEXT_PUBLIC_API_URL` to the Railway API URL.
4. **Create the Vercel admin project:** Import the repo again as a separate project. Set Root Directory to `apps/admin`, enable **Include source files outside of the Root Directory**, and set its production Clerk keys and the same API URL.
5. **Set API CORS:** Copy the exact Vercel production hostnames into Railway `WEB_ORIGINS` as `https://student-host,https://admin-host`. Redeploy Railway after changing the variable.
6. **Verify and deploy:** From a clean checkout run frozen install, `pnpm release:build`, `pnpm typecheck`, and `pnpm test`. Deploy the Railway API; its pre-deploy migration applies the Prisma schema and required system roles. Verify `GET https://<api-domain>/health` returns HTTP 200 and database `ok`. Deploy/redeploy both Vercel apps so the API URL is embedded in their builds.
7. **Create first super-admin:** Sign up with the intended production Clerk account, ensure its Visora user is provisioned, then call authenticated `POST /users/admin-bootstrap` once with `{ "secret": "<temporary secret>" }`. Immediately remove `ADMIN_BOOTSTRAP_SECRET` from Railway and redeploy. Never put this value in source control or chat.
8. **Smoke test:** Verify sign-in, onboarding, student workflows, invitations, admin boundaries, CORS, error handling, and AI configured/fallback behavior. Confirm unauthenticated users cannot perform admin operations.
9. **Harden and launch:** Add rate limits, error/uptime alerts, database monitoring, security headers, privacy/retention/deletion policies, and a rollback owner. For custom domains, update DNS, CORS, API URLs, and Clerk allowed domains/redirect URLs together. Start with a small test group.

## Still required before public launch

- Connect the GitHub repository to Vercel and Railway and add production environment values; the checked-in provider files configure build/deploy behavior but do not create cloud accounts or inject secrets.
- Create production Clerk keys and configure allowed domains, sign-in/up redirects, and authorized origins.
- Add rate limiting and complete security/privacy review for authentication, AI, uploads, reports, and admin actions.
- Decide object storage, moderation, retention/deletion, and analytics policies. Production object-storage upload integration is not implemented yet.
- Configure uptime checks for `/health`, error alerts, database backup monitoring, and an incident/rollback owner.

## Stakeholder walkthrough

Verify:

- Student sign-in and onboarding.
- Dashboard and academic context.
- Learning search, saved materials, and uploads.
- Practice sessions and results.
- AI provider fallback and citations.
- Community posting/reporting.
- Profile and notifications.
- Admin sign-in and role boundaries.
- Invitation acceptance and audit history.
