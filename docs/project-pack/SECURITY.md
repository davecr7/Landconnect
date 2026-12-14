# Security and Privacy Requirements

## Authentication
- Hash passwords with bcrypt (never store plaintext passwords).
- Use HTTP-only, Secure cookies in production.
- Configure SameSite and CORS deliberately for the Vercel/Render domains.
- Implement CSRF protection where cookie-based authentication requires it.
- Rate-limit login, registration, password reset and AI endpoints.
- Do not trust role or user IDs supplied by the browser.

## Authorization
- Enforce ownership checks on the server for listing edits/deletes.
- Enforce conversation membership for message history and socket events.
- Restrict admin endpoints with server-side admin middleware.
- Never allow public registration to create an admin account.
- Keep pending/rejected consultant profiles and reviewer feedback private; the public directory and profile-detail endpoint expose approved profiles only.

## Uploads
- Validate file size, extension and actual MIME/content type.
- Use allowlists for image and document formats.
- Store sensitive verification documents privately.
- Do not expose private document URLs through public property endpoints.
- LandConnect stores submitted files as authenticated private Cloudinary assets. Owners and moderators/admins can obtain an authenticated download redirect; the signed download expires after five minutes.
- Uploads are limited to five PDF, JPEG, PNG, or WebP files per submission, 10 MB per file, with declared MIME type, extension, and file signature checked.
- Avoid logging document contents, credentials or tokens.
- Consider malware scanning before allowing document review.

## Data handling
- Return only fields needed by the client.
- Do not return password hashes, private notes or secrets.
- Protect user contact details and precise private addresses.
- Provide clear privacy and acceptable-use information.
- Keep audit logs for sensitive administrative decisions.

## AI
- Keep provider keys on the server.
- Limit request size and usage.
- Treat user input and retrieved content as untrusted.
- Do not let the model approve listings or verification requests.
- Ground property recommendations in actual database results.
- Clearly state that AI is not legal advice and cannot authenticate title documents.

## Operational
- Use environment variables and separate development/production secrets.
- Never commit `.env` files.
- Use HTTPS.
- Keep dependencies updated.
- Add centralized error handling without exposing stack traces in production.
