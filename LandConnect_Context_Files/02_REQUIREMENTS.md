# 02 -- Functional and Non-Functional Requirements

## 1. Accounts and authentication

-   Users can register with name, email and password.
-   Email addresses must be normalized and unique.
-   Passwords must be securely hashed; never store plaintext passwords.
-   Users can log in and log out.
-   Password reset must use short-lived, single-use tokens.
-   Authentication errors should not reveal whether an email exists.
-   Users can update their profile and manage account settings.
-   Account deletion/deactivation must have a documented data-retention
    process.
-   Authorization is enforced on the server, not only hidden in the UI.

## 2. User profiles

-   Public profile: display name, profile image, short bio, location at
    an appropriate level, and capabilities.
-   Seller profile may show active listings.
-   Consultant profile may show expertise, service areas, experience and
    contact/request options.
-   Private account data must not be returned by public profile APIs.
-   Users can report profiles.

## 3. Property listings

A listing should support: - Title and description. - Property type,
initially land. - Asking price and currency (NGN initially). - Location
fields: country, state, city/area, and optional more precise location. -
Land area and unit (e.g. square metres, acres, plots only where plot
dimensions are clearly stated). - Photos with ordering and captions. -
Seller reference. - Listing status: draft, pending_review, published,
rejected, archived, sold, or removed. - Created and updated
timestamps. - A clear statement that listing information is
seller-provided unless otherwise explicitly reviewed.

Rules: - Only the owner or authorized moderator can edit a listing. -
Only eligible listings can be published. - Validate image type, size and
count. - Do not accept arbitrary external image URLs as trusted
uploads. - A seller must not be able to set their own verification
status. - Changes to important listing facts may trigger re-review. -
Provide report and moderation actions.

## 4. Search and discovery

-   Search by keyword and location.
-   Filter by minimum/maximum price, state/city, land area and status.
-   Sort by newest and price.
-   Paginate results; never return an unbounded listing collection.
-   Validate and cap filter values.
-   Search results must only include listings visible to the requesting
    user.
-   Later: geospatial radius and map search.

## 5. Enquiries and communication

MVP: - Buyer submits an enquiry against a listing. - Seller can view and
respond through an in-app enquiry thread or a controlled contact flow. -
Enquiries have status and timestamps. - Rate-limit enquiry creation and
prevent spam. - Do not reveal private email/phone details by default.

Later: - Real-time messaging, read receipts, notifications and blocking.

## 6. Community

-   Authenticated users can create text posts.
-   Users can comment on posts.
-   Users can react/unreact.
-   Users can report posts and comments.
-   Owners can edit/delete their own content subject to moderation/audit
    rules.
-   Moderators can hide or remove content and record a reason.
-   Add pagination and rate limits.
-   Prevent stored and reflected XSS by safely rendering user content.

## 7. Consultants

-   Users can create or request a consultant profile.
-   Profile includes areas of expertise, service locations, experience
    and a biography.
-   Platform may request evidence for professional claims, but must
    define what is checked.
-   Consultant status labels must describe the actual check performed.
-   Buyers can submit consultation requests with topic, preferred
    contact method and optional message.
-   Consultants can accept, decline or respond to requests.
-   Do not imply that a consultant is legally licensed unless that
    specific credential has been verified through an appropriate source.

## 8. Moderation and administration

-   Admin dashboard for reports and review queues.
-   Report categories: suspected fraud, misleading information,
    harassment, spam, impersonation, inappropriate content, other.
-   Moderators can hide/unpublish content, suspend accounts and record
    reasons.
-   Sensitive actions require authorization and audit logging.
-   Provide an appeal/contact process before permanent enforcement where
    practical.
-   Admin routes must be protected by server-side permissions.

## 9. Non-functional requirements

### Security

-   HTTPS in production.
-   Secure password hashing.
-   Secure, HttpOnly, SameSite cookies if cookie-based authentication is
    used.
-   CSRF protection where relevant to cookie authentication.
-   Input validation and output encoding.
-   Rate limiting and abuse controls.
-   Secure upload validation.
-   Secrets stored in environment variables or a secrets manager.
-   Dependency updates and vulnerability review.
-   Least-privilege database credentials.

### Performance

-   Paginated API responses.
-   Image resizing/compression and CDN delivery.
-   Database indexes for common filters.
-   Avoid N+1 query patterns.
-   Define measurable performance budgets before launch.

### Reliability

-   Centralized error handling.
-   Structured logs without passwords, tokens or sensitive documents.
-   Health-check endpoint.
-   Backups and tested restore process.
-   Graceful handling of external service failures.

### Accessibility and usability

-   Responsive mobile-first layouts.
-   Semantic HTML and keyboard navigation.
-   Visible focus states and accessible labels.
-   Good contrast and useful validation messages.
-   Empty, loading, success and error states for all major flows.

### Maintainability

-   Modular frontend and backend.
-   Consistent naming and formatting.
-   Automated tests for critical business rules.
-   Documented API contracts and environment variables.
