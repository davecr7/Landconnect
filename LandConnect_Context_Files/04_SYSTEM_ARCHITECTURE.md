# 04 -- System Architecture

## 1. High-level architecture

``` text
Browser / Mobile Web
        |
        v
React + Vite Client
        |
        | HTTPS / JSON REST API
        v
Node.js + Express API
        |
        +---- Authentication / Authorization
        +---- Validation / Business Services
        +---- Upload Service
        +---- Moderation / Audit
        |
        +---- MongoDB Atlas
        |
        +---- Cloudinary (images)
        +---- Email provider (transactional email)
```

The React client is not trusted. All authorization, validation and
business rules must be enforced by the API.

## 2. Suggested repository structure

A monorepo is recommended for a learning project:

``` text
landconnect/
├── client/
│   ├── public/
│   └── src/
│       ├── app/
│       ├── assets/
│       ├── components/
│       ├── features/
│       │   ├── auth/
│       │   ├── listings/
│       │   ├── community/
│       │   ├── consultants/
│       │   ├── enquiries/
│       │   └── profile/
│       ├── hooks/
│       ├── lib/
│       ├── pages/
│       ├── routes/
│       └── styles/
├── server/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── modules/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── listings/
│       │   ├── enquiries/
│       │   ├── community/
│       │   ├── consultants/
│       │   ├── reports/
│       │   └── admin/
│       ├── services/
│       ├── utils/
│       ├── app.js
│       └── server.js
├── docs/
├── .gitignore
├── package.json
└── README.md
```

Keep route handlers thin. Put business rules in services and database
access in models/repositories where useful.

## 3. Backend request flow

1.  Request reaches Express.
2.  Security and request-size middleware run.
3.  Authentication middleware identifies the user when required.
4.  Authorization checks the user's permission.
5.  Validation parses and checks request parameters/body.
6.  Controller calls a service.
7.  Service applies business rules and accesses MongoDB or external
    services.
8.  Response is returned using a consistent JSON format.
9.  Errors go through centralized error middleware.

## 4. Frontend structure

Use feature-based organization. Each feature can contain its page
components, API functions, hooks and validation schemas.

Recommended: - React Router for navigation. - A small shared API client
for requests. - Feature-level state first; introduce a global state
library only if real complexity requires it. - Keep secrets out of
client environment variables. Anything bundled into a React app is
public. - Protect routes for user experience, but never treat route
guards as backend authorization.

## 5. API conventions

-   Base path: `/api/v1`
-   JSON request/response bodies.
-   Use plural nouns for resource paths.
-   Use HTTP methods consistently.
-   Return appropriate HTTP status codes.
-   Paginate list endpoints.
-   Validate query parameters and request bodies.
-   Use a consistent error shape.

Example success:

``` json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Example error:

``` json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the submitted fields",
    "details": []
  }
}
```

Do not expose stack traces or internal database errors in production.

## 6. Configuration

Server environment variables (examples; names can be adjusted):

``` text
NODE_ENV=
PORT=
MONGODB_URI=
CLIENT_ORIGIN=
SESSION_SECRET=
JWT_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EMAIL_PROVIDER_API_KEY=
```

Use only the authentication secrets required by the chosen design. Never
commit `.env` files. Provide `.env.example` with placeholder values
only.

## 7. Authentication design decision

For a browser-based application, prefer secure server-managed sessions
or short-lived access tokens with refresh handled through secure
HttpOnly cookies. If using cookies, configure Secure in production,
HttpOnly, appropriate SameSite, CSRF protection where needed, and strict
CORS origin allowlists. Do not store long-lived authentication tokens in
localStorage.

Document the final authentication approach before implementation.

## 8. Deployment shape

-   React client: Vercel or another static/frontend host.
-   Express API: Render, Railway or a managed Node host.
-   Database: MongoDB Atlas.
-   Images: Cloudinary.
-   Domain: custom domain with HTTPS.
-   Configure production CORS, cookies, allowed upload types,
    environment secrets, logs, backups and monitoring.

## 9. Frontend UX and page architecture

### Design direction

Use a modern, professional Nigeria-first real estate visual language.
The community is part of the product, but property discovery remains the
primary experience.

-   Clean typography and generous spacing.
-   Strong, purposeful property photography.
-   Clear price, location and land-size hierarchy.
-   Neutral base colours with one consistent green accent.
-   Responsive layouts, including narrow Android phone widths.
-   Accessible contrast, focus states, form labels and loading states.
-   Avoid clutter, misleading badges and fake scarcity.

### Primary routes

Public routes:

-   `/` -- Home
-   `/explore` -- Search and filter published listings
-   `/listings/:id` -- Listing detail
-   `/consultants` -- Consultant directory
-   `/community` -- Community feed
-   `/login` and `/register` -- Authentication

Authenticated routes:

-   `/sell` -- Create and submit listing drafts
-   `/dashboard` -- Listings, saved properties and enquiries

The `/admin` route must remain permission-protected by server-side
roles even when navigation is hidden in the frontend.

### Required page states

Every major page should support loading, empty, success and error
states:

-   Explore: search, URL-backed filters, sorting, pagination and
    property cards.
-   Property detail: gallery, seller-provided information notice,
    save action, enquiry form and report action.
-   Sell: grouped or multi-step form, draft save, preview intent,
    review submission and prohibited-claim guidance.
-   Consultants: expertise and service-area discovery, factual status
    labels and consultation requests.
-   Community: post composer, feed, comments, reactions, reports and
    topic filtering.
-   Dashboard: listing statuses, saved properties and enquiry threads.
-   Admin: reports, listing reviews, account actions and audit history.

### Reusable frontend components

-   Header and responsive mobile navigation
-   Footer
-   Search bar and filter panel
-   Property card and property gallery
-   Status label with explanatory text
-   Consultant card and consultation request form
-   Post card, comment composer and topic panel
-   Enquiry form
-   Confirmation, alert and toast surfaces
-   Skeleton, empty, error and validation states

### Trust and content language

Use precise, evidence-based wording:

-   Prefer "Seller-provided information".
-   Prefer "Listing reviewed for completeness" only when that exact
    review occurred.
-   Prefer "Identity checked" only when identity was actually checked.
-   Keep verification evidence private and access-controlled.
-   Encourage independent title, survey, identity and due-diligence
    checks before any payment or agreement.

Do not display "Verified land", "Guaranteed ownership",
"Government approved" or "100% safe" unless the claim is backed by an
authoritative, current, precisely scoped check.
