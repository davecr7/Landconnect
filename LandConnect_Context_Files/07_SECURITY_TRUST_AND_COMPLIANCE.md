# 07 -- Security, Trust, Privacy and Compliance

This document is a product and engineering checklist, not legal advice.
Before public launch in Nigeria, obtain qualified advice on applicable
privacy, consumer protection, real estate, advertising, professional
practice, electronic transaction and other relevant obligations.

## 1. Threat model

Consider: - Fake land listings and impersonation. - Stolen or misleading
property photos. - False ownership or title claims. - Account takeover
and password reuse. - Spam enquiries and harassment. - Malicious
uploads. - Unauthorized access to private enquiries or evidence. - Admin
account abuse. - API scraping and denial-of-service. - Social
engineering and off-platform payment scams.

## 2. Account security

-   Hash passwords using a modern password hashing algorithm such as
    Argon2id or bcrypt with an appropriate work factor.
-   Use secure session management.
-   Set cookies HttpOnly, Secure in production and appropriate SameSite.
-   Rotate session identifiers after login and privilege changes.
-   Add login and password-reset rate limits.
-   Use generic authentication error messages.
-   Provide account recovery without exposing whether an email exists.
-   Require stronger protection for administrator accounts.
-   Never log passwords, reset tokens, session IDs or access tokens.

## 3. Authorization

-   Apply least privilege.
-   Check ownership on the server for every listing, post, comment and
    enquiry mutation.
-   Check moderator/admin permission on every admin endpoint.
-   Never rely on a role value supplied by the client.
-   Prevent mass assignment by explicitly selecting writable fields.
-   Do not allow users to set their own moderation, verification or
    account status.

## 4. Input and web security

-   Validate all input on the server.
-   Escape or safely render user-generated content.
-   Prevent NoSQL injection by validating query structures and never
    passing arbitrary client objects directly to MongoDB.
-   Configure CORS with explicit allowed origins.
-   Use security headers.
-   Apply CSRF protection when using cookie-based authentication.
-   Set request body and upload size limits.
-   Rate-limit authentication, enquiries, posts, comments and reports.
-   Keep dependencies updated and scan for known vulnerabilities.

## 5. Upload security

-   Allow only required image formats.
-   Verify actual file content, not just extension.
-   Limit file size, dimensions and number of images.
-   Use a trusted image processing provider.
-   Generate unpredictable asset identifiers.
-   Avoid serving executable content from the upload domain.
-   Remove abandoned uploads.
-   Do not publicly expose private identity or title documents.

## 6. Land listing trust model

The platform must distinguish these concepts:

1.  **Account status** -- whether an account meets platform account
    rules.
2.  **Identity check** -- whether a defined identity-check process was
    completed.
3.  **Listing review** -- whether the listing was reviewed for platform
    completeness/policy.
4.  **Document review** -- which document types were submitted and what
    limited review occurred.
5.  **Legal title and ownership** -- matters requiring appropriate
    independent legal and official due diligence.

Never collapse these into one generic "verified" badge.

A listing review is not proof of ownership. A document upload is not
proof that the document is genuine or current. A consultant profile
review is not proof of a professional licence unless that exact
credential has been checked through a suitable authoritative source.

## 7. Buyer safety guidance

Show clear guidance that users should independently: - Confirm the
seller's identity and authority to sell. - Engage a qualified property
lawyer and relevant professionals. - Check title and ownership through
appropriate official channels. - Confirm survey, boundaries,
encumbrances, disputes, planning and permitted land use as applicable. -
Visit the land and verify its location. - Avoid sending money based only
on messages, images or platform badges. - Use documented agreements and
appropriate payment safeguards.

Do not provide a false impression that LandConnect itself performs these
checks unless the platform later establishes a lawful, auditable service
with defined scope.

## 8. Privacy

-   Collect only information needed for the feature.
-   Explain why information is collected and how it is used.
-   Keep private contact details private by default.
-   Restrict access to identity and credential evidence.
-   Define retention and deletion periods.
-   Support account data access/correction/deletion processes as legally
    required.
-   Protect logs and backups.
-   Do not put personal data into public URLs or analytics events.
-   Use a privacy notice and terms reviewed for the intended markets.

## 9. Moderation

-   Make reporting easy to find.
-   Provide report categories and optional details.
-   Prioritize credible fraud and safety reports.
-   Record moderation decisions and reasons.
-   Restrict access to reports and evidence.
-   Provide an appeal or review channel where appropriate.
-   Do not let reported content remain indefinitely without a defined
    queue process.

## 10. Launch checklist

-   HTTPS enabled.
-   Production secrets configured outside source control.
-   Database network access restricted.
-   Database backups and restore tested.
-   Admin accounts protected.
-   CORS and cookie settings tested in production.
-   Rate limits enabled.
-   Upload restrictions tested.
-   Privacy notice and terms reviewed.
-   Report handling process staffed.
-   Incident response contact and procedure documented.
-   Security tests and dependency checks completed.
