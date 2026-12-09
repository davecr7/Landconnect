# 08 -- Development Roadmap

Build in vertical slices. Each milestone should result in a working,
testable feature.

## Milestone 0 -- Project foundation

Tasks: - Create GitHub repository. - Set up `client` with React and
Vite. - Set up `server` with Node and Express. - Add environment
configuration and `.env.example`. - Add linting/formatting. - Add basic
health endpoint. - Connect MongoDB in development. - Add README and
initial project structure.

Acceptance: - Client runs locally. - Server runs locally. - Health
endpoint responds. - Server connects to database. - Secrets are not
committed.

## Milestone 1 -- UI foundation

Tasks: - Establish typography, spacing, colour tokens and responsive
layout. - Build header, footer and mobile navigation. - Build home
page. - Build reusable property card. - Build empty/loading/error
states.

Acceptance: - Pages work on mobile and desktop. - Navigation works. -
Components are reusable and accessible.

## Milestone 2 -- Authentication and profiles

Tasks: - Register, login, logout and current-user endpoint. - Password
hashing and secure session strategy. - Protected frontend routes. -
Profile view and edit. - Server-side authorization tests.

Acceptance: - User can create an account and sign in. - Unauthorized
requests are rejected. - Private user fields are not exposed. - Session
behavior is secure and documented.

## Milestone 3 -- Property listings

Tasks: - Property Mongoose model. - Create/edit/archive listing. - Image
upload integration. - Listing detail page. - Seller dashboard. -
Moderation status workflow.

Acceptance: - Owner can manage own listing. - Another user cannot edit
it. - Listing validation works. - Image restrictions work. - Unpublished
listings are not public.

## Milestone 4 -- Search and saved listings

Tasks: - Search and filters. - Sorting and pagination. - Saved property
workflow. - Indexes for common queries.

Acceptance: - Search returns only visible listings. - Filters combine
correctly. - Pagination is stable. - Duplicate saves are prevented.

## Milestone 5 -- Enquiries

Tasks: - Buyer enquiry form. - Seller enquiry inbox. - Response/status
workflow. - Spam controls.

Acceptance: - Only listing participants can view an enquiry. - Enquiries
cannot be created for hidden or unavailable properties. - Rate limits
work.

## Milestone 6 -- Community

Tasks: - Create/edit/delete posts. - Feed. - Comments. - Reactions. -
Report controls and moderation.

Acceptance: - Only owners can edit their content. - Moderators can hide
content. - User content is safely rendered. - Lists are paginated and
rate-limited.

## Milestone 7 -- Consultant network

Tasks: - Consultant profile. - Search directory. - Consultation
request. - Accept/decline workflow. - Carefully scoped profile review
status.

Acceptance: - Public profiles expose only approved public fields. -
Private evidence is access-controlled. - Status labels accurately
describe checks performed.

## Milestone 8 -- Admin, testing and launch preparation

Tasks: - Admin moderation dashboard. - Audit logs. - End-to-end critical
user journeys. - Accessibility and performance review. - Security
review. - Production deployment and monitoring. - Backup and restore
test. - Terms and privacy review.

Acceptance: - Admin actions are permission-protected and audited. -
Critical flows pass tests. - Production secrets are configured. - Error
monitoring and backup process are active. - Trust and safety workflows
are ready to operate.

## Testing strategy

### Unit tests

-   Validation schemas.
-   Price and land-area parsing.
-   Permission/business rules.
-   Status transitions.

### Integration tests

-   Authentication endpoints.
-   Listing CRUD and ownership.
-   Search filters.
-   Enquiry permissions.
-   Post/comment moderation.
-   Consultant request workflow.

### End-to-end tests

-   Register → login → create listing → publish/review → search →
    enquiry.
-   Create community post → comment → report.
-   Create consultant profile → receive consultation request.

### Manual tests

-   Android phone viewport.
-   Slow network.
-   Keyboard-only navigation.
-   Invalid forms and upload errors.
-   Unauthorized access attempts.

## Git workflow

-   Keep `main` stable.
-   Use feature branches such as `feat/authentication`,
    `feat/property-listings`.
-   Make small commits with clear messages.
-   Open pull requests, even for solo practice, to review changes.
-   Do not commit `.env`, credentials, uploaded private documents or
    database dumps.

## Definition of done

A feature is complete when: - Requirements are met. - Validation and
authorization are enforced on the server. - Loading, empty, success and
error states exist. - Critical tests pass. - Responsive and accessible
behavior is checked. - Documentation is updated. - No secrets or
sensitive data are exposed.
