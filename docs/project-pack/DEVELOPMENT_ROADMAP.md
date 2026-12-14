# Development Roadmap

Build and test incrementally. Do not generate the whole app in one pass.

## Phase 0 — Repository and architecture
- Inspect existing repository before changing files.
- Preserve working code and current design decisions.
- Confirm whether repository already has client/server folders.
- Add environment examples and documentation.
- Establish linting/formatting if appropriate.

**Exit criteria:** App runs locally; frontend and backend health checks work.

## Phase 1 — UI foundation
- Set design tokens, typography, colors, spacing and responsive layout.
- Build navbar, footer, homepage and reusable property card.
- Create routes for Explore and Property Details.
- Use realistic sample data only in development; clearly separate it from production.

**Exit criteria:** Responsive public pages with consistent design.

## Phase 2 — Backend and authentication
- Express setup, MongoDB connection, error middleware.
- User model and auth endpoints.
- Password hashing and secure cookie strategy.
- Auth context and protected routes.
- Profile page.

**Exit criteria:** Registration/login/logout and server-side protected endpoints work.

## Phase 3 — Marketplace
- Property model and validation.
- Seller create/edit/archive listing.
- Cloudinary image upload.
- Explore API with filters, sorting and pagination.
- Property details page.
- Listing moderation before publication.

**Exit criteria:** Seller can publish a listing after required approval; buyer can find and view it.

## Phase 4 — Verification
- Private document upload.
- Verification request model and workflow.
- Admin review queue.
- Status and decision history.
- Seller-facing status and notes.

**Exit criteria:** Full submit-review-decision flow works with private documents.

## Phase 5 — Map and messaging
- Leaflet map and property coordinates.
- Marker previews.
- Conversation and message models.
- REST message history plus Socket.IO events.
- Authorization and abuse reporting.

**Exit criteria:** Buyers can locate listings and securely message sellers.

## Phase 6 — AI assistant and admin
- AI chat endpoint and UI.
- Platform FAQ grounding.
- Database-backed property search tool.
- Rate limits and usage limits.
- Admin overview, user/listing/report management and audit logs.

**Exit criteria:** AI gives grounded assistance; admins can manage core operations.

## Phase 7 — Quality and deployment
- Responsive testing on phone/tablet/desktop.
- API and component tests.
- Security review.
- Configure Vercel, Render, MongoDB Atlas and Cloudinary.
- Configure CORS, cookies, environment variables and production URLs.
- Smoke test all critical user journeys.

**Exit criteria:** Production deployment works and all critical acceptance tests pass.

## Suggested implementation order
1. Foundation and UI.
2. Authentication.
3. Create and browse listings.
4. Listing moderation.
5. Verification.
6. Map.
7. Messaging.
8. Admin dashboard.
9. AI assistant.
10. Testing and deployment.

Keep each task small enough to review and test before moving on.
