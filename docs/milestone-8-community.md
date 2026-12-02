# Milestone 8 — Community

**Status:** Implemented as an authenticated, university-scoped community foundation.

## Delivered

- University-scoped published post feed.
- Latest, popular, and following feed filters.
- Text search across post content.
- Authenticated post composer with 3000-character validation.
- Post likes and saves.
- Top-level comments and replies.
- User follow and unfollow actions.
- Native post sharing or clipboard fallback.
- Post reporting with a reason and moderation-ready report record.
- Author-owned post removal through soft removal (`REMOVED` status).
- University peer list and peer count.
- Loading, empty, success, and error feedback states.
- Responsive community layout and controls.

## API routes

- `GET /community/feed?q=&filter=`
- `POST /community/posts`
- `DELETE /community/posts/:postId`
- `PUT|DELETE /community/posts/:postId/like`
- `PUT|DELETE /community/posts/:postId/save`
- `POST /community/posts/:postId/comments`
- `POST /community/posts/:postId/report`
- `PUT|DELETE /community/users/:userId/follow`

All routes require an authenticated Clerk session and an active academic enrollment.

## Data behavior

- Posts are visible only from users enrolled at the current user's university.
- Feed actions are persisted with `PostLike`, `PostSave`, `Comment`, `Follow`, and `Report` models.
- Post deletion changes the post status to `REMOVED` rather than physically deleting data.
- Report submissions remain `PENDING` until an Admin moderation workflow processes them.
- Existing database models provide the foundation without requiring a new migration.

## Product limitations

- Post media upload and media storage are not implemented.
- Comment editing and comment deletion are not included.
- Direct profile preview navigation is not implemented.
- Shares are native or clipboard links rather than persisted repost activity.
- Moderation review and community administration belong to Milestone 10.
- The follow filter depends on persisted `Follow` records and is not ranked or personalized beyond that relation.
- Feed popular ordering uses persisted like count; a configurable ranking algorithm is not included.

## Validation

- Community API and web TypeScript checks pass.
- Community routes are registered by the NestJS application module.
- The implementation uses existing Prisma community models and requires no additional migration.
