# Milestone 9 — Profiles and Notifications

**Status:** Implemented with database-backed profile activity, saved content, account preferences, and notification records.

## Delivered

- Authenticated profile overview endpoint.
- Student identity, Clerk email, avatar, bio, and phone number display.
- Active academic university, programme, level, semester, and matriculation metadata.
- Learning interests persisted on `StudentProfile`.
- Profile editing for display name, bio, phone number, and interests.
- Real material-view, material-save, attempt, answer, community-post, reply, and saved-post metrics.
- Saved learning materials and saved community posts.
- Persistent account preferences for email notifications, study reminders, and community updates.
- Authenticated notification list and unread count.
- Mark-all-notifications-read workflow.
- Notification links rendered when a persisted link is available.
- Loading, empty, edit, and error states.
- Profile and notification responsive UI.

## API routes

- `GET /profile/me`
- `PUT /profile/me`
- `GET /profile/saved`
- `PUT /profile/preferences`
- `GET /profile/notifications`
- `PUT /profile/notifications/read`

All routes require Clerk authentication and a provisioned Visora user.

## Migration

- `20261128140000_profile_preferences`
- Adds `interests` to `StudentProfile`.
- Creates `AccountPreference` with notification preference booleans.

The migration is applied and `prisma migrate status` reports the database is up to date.

## Product limitations

- Clerk password, privacy, and account security management remain managed in the Clerk/account provider rather than a custom password workflow.
- Profile metrics are activity counts, not configurable semester goals or completion percentages.
- Learning interests are free-form strings rather than a normalized interest catalog.
- Individual notification read state is only updated by mark-all-read; no future `PUT /notifications/:id/read` endpoint is required by the current UI.
- Notification creation is already supported by application models and should be added alongside producing events in later workflows.
