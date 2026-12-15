# API Contract (Initial Plan)

Base path: `/api`. Use JSON for ordinary requests and multipart/form-data for uploads. Return consistent response shapes and HTTP status codes.

## Response convention
Success:
```json
{ "success": true, "data": {} }
```
Error:
```json
{ "success": false, "message": "Human-readable message", "code": "OPTIONAL_CODE" }
```

## Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

Logging out, including the inactivity timeout, expires the authentication cookie only. It does not delete or deactivate the user's MongoDB account or related data. The client may retain the last visited route as navigation metadata and restore it after the user signs in again; it does not store account data in browser storage.

## Users
- `GET /api/users/me`
- `PATCH /api/users/me`

## Properties
- `GET /api/properties` — query: `q`, `state`, `city`, `minPrice`, `maxPrice`, `minSize`, `maxSize`, `landType`, `verificationStatus`, `sort`, `page`, `limit`
- `POST /api/properties`
- `GET /api/properties/:id`
- `PATCH /api/properties/:id`
- `DELETE /api/properties/:id` — archive preferred over permanent deletion
- `POST /api/properties/:id/images`
- `PATCH /api/properties/:id/status` — seller-owned sold/archive action or admin moderation, enforced by authorization

## Consultants
- `GET /api/v1/consultants` — public, approved profiles only
- `GET /api/v1/consultants/me/profile` — authenticated user's own profile and review feedback
- `POST /api/v1/consultants/profile` — authenticated profile create/update; submissions return to pending review
- `GET /api/v1/admin/consultants/pending` — moderator/admin review queue
- `PATCH /api/v1/admin/consultants/:id/review` — approve or decline with seller-facing feedback

## Verification
- `POST /api/v1/properties/:id/verification` — authenticated owner uploads up to five private PDF/JPEG/PNG/WebP documents; repeat submissions are allowed after more information is requested or a request is declined
- `GET /api/v1/users/me/verifications` — seller's own statuses and document metadata
- `GET /api/v1/admin/verifications` — moderator/admin review queue
- `GET /api/v1/verifications/:id/documents/:documentId` — short-lived private download redirect for the owner or moderator/admin
- `PATCH /api/v1/admin/verifications/:id` — set under review, mark review complete, decline, or request more information

The public property response includes only `verificationStatus`; private file identifiers, document URLs, and seller-visible review notes are not public. Request/review responses expose only document metadata. A completed platform review is not a legal or title guarantee.

## Messaging
- `GET /api/conversations`
- `POST /api/conversations` — propertyId and recipientId
- `GET /api/conversations/:id/messages`
- `POST /api/conversations/:id/messages`
- Socket.IO events: `conversation:join`, `message:send`, `message:new`, `message:read`
- Verify conversation membership on every operation and socket event.

## Reports
- `POST /api/reports`
- `GET /api/admin/reports`
- `PATCH /api/admin/reports/:id`

## Admin
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/status`
- `GET /api/admin/properties`
- `PATCH /api/admin/properties/:id/moderation`

## AI
- `POST /api/ai/chat`
- Request may include message, conversation context, and optional search filters.
- The server must query the database for actual listings before presenting listing matches.
- Never accept arbitrary database queries or privileged instructions from the client.

## Implementation requirements
- Validate all parameters and bodies.
- Enforce authentication and ownership/role authorization.
- Add pagination and sensible limits.
- Rate-limit authentication, uploads, reports, and AI endpoints.
- Do not leak stack traces, private document URLs, password hashes, tokens, or admin-only notes.
