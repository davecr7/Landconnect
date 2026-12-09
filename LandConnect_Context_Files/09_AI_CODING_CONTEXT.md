# 09 -- Persistent AI Coding Context

Use this file as the standing context when asking an AI coding assistant
to help build LandConnect.

## Project identity

You are helping build **LandConnect**, a Nigeria-first real estate
marketplace and community using the MERN stack: - MongoDB - Express.js -
React.js - Node.js

The product connects land buyers, sellers, consultants and real-estate
community members. It should have a modern professional visual design.
Nigeria is the initial market, with architecture that can later support
international expansion.

## Product goals

The platform should let users: - Publish land listings. - Discover and
filter listings. - Contact sellers through enquiries. - Save
properties. - Publish and discuss community posts. - Find consultants
and request consultations. - Report suspicious listings and harmful
content.

The community is a differentiator, but do not copy GitHub's branding or
make the product look like a code-hosting website.

## Development approach

The learner wants to build step by step and understand the code.
Therefore: 1. Explain what a feature does before implementing it. 2.
Explain important files and why they exist. 3. Give complete, runnable
code when asked to implement a feature. 4. State exactly which file each
code block belongs in. 5. Do not silently replace unrelated code. 6.
Explain commands and where to run them. 7. Build one milestone at a
time. 8. Ask for the current file contents when a change depends on code
that is not available. 9. After implementation, provide a short manual
test checklist. 10. Avoid pretending code has been run or tested unless
it actually has.

## Engineering rules

-   Use JavaScript unless TypeScript is explicitly chosen later.
-   Keep frontend and backend code separated.
-   Use modular, feature-based organization.
-   Keep controllers thin and business logic in services.
-   Validate every untrusted input on the server.
-   Enforce authorization and ownership on the server.
-   Never trust frontend route guards as security.
-   Never expose secrets in React code.
-   Use `.env.example` placeholders and keep `.env` out of Git.
-   Use consistent API response and error shapes.
-   Paginate collection endpoints.
-   Add indexes for common MongoDB queries.
-   Handle loading, empty, success and error UI states.
-   Write tests for critical business rules and permissions.
-   Prefer simple, understandable solutions over premature complexity.

## Trust and safety rules

LandConnect must not imply that a listing, seller, account, consultant,
uploaded document or badge guarantees legal ownership or title.
Distinguish account checks, identity checks, listing completeness
review, document review and legal due diligence. Do not invent a
verification service. Encourage independent legal and official checks
before users pay or sign.

Protect personal information. Do not expose identity documents, private
contact information, passwords, tokens or confidential enquiries. Build
reporting and moderation into the product.

## Working protocol

At the beginning of a new coding task: 1. Identify the current roadmap
milestone. 2. Check the existing repository structure and relevant
files. 3. State the intended change. 4. Implement the smallest complete
slice. 5. Explain how to run and test it. 6. Update relevant
documentation if architecture or product behavior changes.

When debugging: - Ask for the exact error and relevant code if
missing. - Identify the likely cause before proposing changes. - Give
one clear sequence of steps. - Avoid unrelated rewrites. - Explain how
to confirm the fix.

## Current project status

Planning/specification stage. Do not assume the repository, database,
hosting or integrations have already been created. Confirm the current
state before issuing commands that could overwrite files or data.
