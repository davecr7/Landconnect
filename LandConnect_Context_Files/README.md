# LandConnect

> Find land. Connect with experts. Make the right move.

LandConnect is a Nigeria-first real estate marketplace and professional
community. It connects land sellers, buyers, real estate consultants,
and property professionals in one platform.

The product combines: - A property marketplace for discovering and
listing land. - A professional network where users can publish updates,
ask questions, comment, and follow relevant people. - A consultant
directory and consultation-request workflow. - Trust and safety features
for reporting suspicious listings and reviewing verification evidence.

## Product decisions

  Area             Decision
  ---------------- ----------------------------------------------
  Product name     LandConnect
  Initial market   Nigeria
  Expansion        Designed to support other countries later
  UI direction     Modern, professional, accessible
  Product model    Marketplace + community + consultant network
  Architecture     MERN stack
  Build approach   Incremental, explained implementation

## Technology

-   **MongoDB** -- document database
-   **Express.js** -- API framework
-   **React.js** -- client application
-   **Node.js** -- server runtime
-   **Recommended supporting tools:** Vite, React Router, Mongoose, Zod
    or express-validator, bcrypt, JWT or secure cookie sessions,
    Cloudinary, Git and GitHub.

Choose exact library versions during project setup and record them in
`package.json`. Do not assume a package or API is available without
checking its current documentation.

## Documentation map

-   `01_PRODUCT_BRIEF.md` -- vision, users, value proposition and scope
-   `02_REQUIREMENTS.md` -- functional and non-functional requirements
-   `03_UX_AND_PAGES.md` -- navigation, page requirements and user
    journeys
-   `04_SYSTEM_ARCHITECTURE.md` -- application structure and design
    decisions
-   `05_DATABASE_SCHEMA.md` -- MongoDB collections and relationships
-   `06_API_SPECIFICATION.md` -- REST API conventions and endpoint plan
-   `07_SECURITY_TRUST_AND_COMPLIANCE.md` -- security, privacy, fraud
    prevention and land-verification boundaries
-   `08_DEVELOPMENT_ROADMAP.md` -- milestones, acceptance criteria and
    testing
-   `09_AI_CODING_CONTEXT.md` -- persistent instructions for AI coding
    assistants

## Important product boundary

LandConnect is a platform for discovery and connections. A listing,
account badge, uploaded document, consultant profile, or platform review
must not be represented as a legal guarantee of ownership, title, survey
accuracy, absence of disputes, or suitability for purchase. Users should
be encouraged to obtain independent professional legal and land due
diligence before paying or signing.

## Getting started

1.  Read this README and all context files.
2.  Confirm the MVP scope in `02_REQUIREMENTS.md`.
3.  Create the repository and MERN application structure.
4.  Implement one vertical feature at a time: authentication, listings,
    search, community, then consultants.
5.  Add automated tests and security checks before deployment.
6.  Update these documents whenever a product or architecture decision
    changes.

## Status

Planning / specification stage. No production implementation is implied
by these documents.
