# Milestone 11 — Integration, Accessibility, and Quality

**Status:** Integration foundation implemented with role guards, health readiness, keyboard navigation, responsive layouts, unit tooling, and browser smoke tests.

## Delivered

- Clerk authentication guard for student API routes.
- Database-backed administrator role guard for `/admin` routes.
- Separate student and administrator applications on ports `3000` and `3002`.
- CORS support for both local origins.
- Public `GET /health` readiness endpoint with database state.
- Student and admin skip-navigation links.
- Main landmark IDs for keyboard navigation.
- Existing loading, empty, success, and error UI states across student routes.
- Responsive layouts for student, admin, and sign-in screens.
- Vitest unit-test foundation.
- Playwright browser smoke-test foundation.
- Public route, protected-route, and admin sign-in smoke coverage.
- Test scripts in the root package.

## Commands

```powershell
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm --filter @visora/api typecheck
pnpm --filter @visora/web typecheck
pnpm --filter @visora/admin typecheck
```

## API readiness

```text
GET http://localhost:3001/health
```

The response reports process availability and a database `ok` or `degraded` state.

## Role enforcement

- `ClerkAuthGuard` verifies Clerk bearer sessions.
- `AdminAuthGuard` additionally verifies `SUPER_ADMIN`, `CONTENT_ADMIN`, or `MODERATOR` roles in Prisma.
- Student routes remain in the student middleware and are protected by Clerk.
- Admin privilege is not inferred from the main app UI.
- Invitation acceptance is a normal authenticated user action before administrator role assignment.

## Browser testing

Playwright starts the student app and checks:

- Landing page rendering.
- Protected route handling.
- Admin sign-in route reachability.

Administrator moderation and student-authenticated workflows require real Clerk test credentials and should be run in a dedicated test environment.

## Accessibility scope

- Skip links are available in student and admin layouts.
- Main landmark targets are present.
- Interactive controls use native buttons and labels or form labels.
- Loading and error states include text and/or live alert roles.
- Responsive navigation remains available at mobile widths.

## Validation status

- Workspace TypeScript checks pass.
- Vitest unit suite passes with 2 tests.
- Playwright discovers 3 Chromium smoke tests.
- API, web, and admin route structures compile.
- Live authenticated E2E execution requires running applications and real Clerk test sessions.

## Known limitations

- No automated browser accessibility engine is configured yet.
- Full keyboard traversal and screen-reader testing require manual validation.
- No authenticated Playwright Clerk session fixture is included.
- No API integration test database or isolated test environment is configured.
- Cross-browser testing, visual regression, and end-to-end test reporting are not complete.
- Production observability and tracing belong to Milestone 12.
