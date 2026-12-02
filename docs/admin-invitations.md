# Administrator Invitations

## Identity model

A person uses one Clerk account across the student app and admin app. Administrator access is an additional local role stored in `UserRole`, not a separate account.

## First super administrator

1. Sign in normally through the main app or provision a Clerk account through `POST /users/provision`.
2. Set `ADMIN_BOOTSTRAP_SECRET` in the API server environment.
3. Call `POST /users/admin-bootstrap` with the secret:

```json
{
  "secret": "replace-with-a-long-random-one-time-secret"
}
```

This only succeeds while no `SUPER_ADMIN` role exists. After the first super administrator is created, remove the bootstrap secret or stop exposing it.

## Invite an administrator

A super administrator calls:

```http
POST /admin/invitations
Authorization: Bearer <admin-session-token>

{
  "email": "community.member@example.com",
  "role": "MODERATOR"
}
```

Supported roles:

- `MODERATOR`
- `CONTENT_ADMIN`
- `SUPER_ADMIN`

The response contains a one-time token. The API stores only a SHA-256 token hash. Send the token to the invitee through a secure out-of-band channel. Email delivery is not implemented in this milestone.

## Accept an invitation

The invitee signs in normally with a Clerk account that uses the invited email, then calls:

```http
POST /users/admin-invitations/accept
Authorization: Bearer <clerk-session-token>

{
  "token": "invitation-token"
}
```

Acceptance succeeds only when:

- The invitation is pending and not expired.
- The Clerk account email matches the invited email.
- The target role exists.

## Access rules

- The admin app remains visually and operationally separate at port `3002`.
- A student can also hold an administrator role under the same Clerk identity.
- Uninvited users cannot accept roles.
- Only super administrators can create or revoke invitations.
- Invitation creation, acceptance, revocation, and bootstrap actions are audited.
