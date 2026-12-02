# Milestone 10 — Admin Platform

**Status:** Implemented as a role-protected administration foundation with real overview, moderation, audit, university, material, report, and user-role APIs.

## Delivered

- Separate Next.js administration application on port `3002`.
- Clerk authentication provider in the admin application.
- API role guard requiring `SUPER_ADMIN`, `CONTENT_ADMIN`, or `MODERATOR`.
- Platform overview metrics and recent audit activity.
- University listing and super-admin university creation.
- Learning material listing and approve/reject actions.
- Community report listing and resolve/dismiss actions.
- User listing and super-admin role assignment.
- Moderation action persistence and audit log persistence.
- Admin loading, error, status, and moderation states.
- Responsive admin navigation and dashboard layout.

## API routes

- `GET /admin/overview`
- `GET|POST /admin/universities`
- `GET /admin/materials`
- `PUT /admin/materials/:materialId/status`
- `GET /admin/reports`
- `PUT /admin/reports/:reportId/status`
- `GET /admin/users`
- `PUT /admin/users/:userId/roles`
- `GET /admin/audit`

All routes require Clerk authentication and an administrator role.

## Role behavior

- `MODERATOR`: overview and moderation/report actions.
- `CONTENT_ADMIN`: content moderation and overview workflows.
- `SUPER_ADMIN`: includes super-admin-only university creation and user role assignment.

## Product limitations

- Dedicated CRUD screens for courses, topics, questions, flashcards, announcements, and full academic hierarchy are not implemented.
- University creation exists, but program, level, semester, and course management still require later dedicated endpoints and UI.
- Material moderation updates the existing `LearningMaterial` status and reviewer metadata.
- Report resolution persists a `ModerationAction` and audit entry.
- Role assignment cannot remove the acting administrator's own roles.
- The admin app depends on separate Clerk configuration and the NestJS API environment.

## Validation

- Admin API and admin web TypeScript checks pass.
- Prisma schema and migrations remain compatible; this milestone uses existing administrator, moderation, report, and audit models.
- Database migration status remains up to date.
