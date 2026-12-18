# LandConnect

A Nigeria-first land marketplace and professional community built with React, Vite, Express and MongoDB.

## Requirements

- Node.js 20 or later
- npm
- MongoDB local instance or MongoDB Atlas

## Setup

```bash
npm install
npm install --prefix server
npm install --prefix client
```

Create `server/.env` with these settings. Keep the file private and never
paste credentials into chat or commit them:

```text
NODE_ENV=development
PORT=5000
MONGODB_URI=<your MongoDB connection string>
CLIENT_ORIGIN=http://localhost:5173
SESSION_SECRET=<at least 32 random characters>
GOOGLE_CLIENT_ID=<Google OAuth client ID>
GOOGLE_CLIENT_SECRET=<Google OAuth client secret>
GOOGLE_CALLBACK_URL=http://localhost:5000/api/v1/auth/google/callback
CLOUDINARY_CLOUD_NAME=<Cloudinary cloud name>
CLOUDINARY_API_KEY=<Cloudinary API key>
CLOUDINARY_API_SECRET=<Cloudinary API secret>
```

Listing image uploads use Cloudinary. Configure the three `CLOUDINARY_` values
in the server environment; keep the API secret server-side. Production startup
validates these settings so a deployment cannot appear healthy while photo
uploads are unavailable. The upload endpoint accepts up to 12 JPEG, PNG, or
WebP images, up to 5 MB each.
Land-document submissions use the same Cloudinary credentials and are stored
as authenticated private files. Sellers and moderators receive access only
through the authenticated application; private document URLs are not returned
by public listing endpoints.

In production, set `NODE_ENV=production`, `MONGODB_URI`, `SESSION_SECRET`
(at least 32 characters), and `CLIENT_ORIGIN` in the hosting provider's
environment settings. `CLIENT_ORIGIN` accepts comma-separated frontend
origins. Configure the MongoDB Atlas network access list to allow the
hosting environment to connect.

The client uses `VITE_API_URL` to choose the API base URL. Vite embeds
`VITE_` variables in the browser bundle, so this value is public by
design and must only contain the public API URL (never a credential or
secret). It defaults to `http://localhost:5000/api/v1`; set it in
Vercel's frontend build environment to
`https://<your-render-service>.onrender.com/api/v1`, then redeploy the
frontend. Keep `MONGODB_URI`, `SESSION_SECRET` and
`GOOGLE_CLIENT_SECRET` as server-only Render environment variables
without a `VITE_` prefix.

## Run

```bash
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000
- Liveness: http://localhost:5000/api/v1/health
- Readiness (requires MongoDB): http://localhost:5000/api/v1/ready

The API exits instead of accepting traffic if MongoDB cannot connect.
The root `render.yaml` configures the API service with `server` as its
root directory, `npm install` as its build command, `npm start` as its
start command, and `/api/v1/ready` as its health-check path. Sync that
Blueprint in Render or apply those same settings to an existing service.
Add the MongoDB URI and Vercel origin in Render's environment settings.
In Google Cloud Console, allow `http://localhost:5173` as a JavaScript
origin and `http://localhost:5000/api/v1/auth/google/callback` as the
local authorized redirect URI. In production, set `GOOGLE_CALLBACK_URL`
to `https://<your-render-api>.onrender.com/api/v1/auth/google/callback`
and register that exact URI with Google. The first origin in
`CLIENT_ORIGIN` is where OAuth redirects back to the frontend.

## Consultant directory

Sign in and open **Consultants** to create or update a consultant profile.
Profiles are reviewed by a moderator/admin before they appear publicly; updates
to a listed profile return it to review. Moderators can review submissions at
`/admin`.

## Admin setup

Admin roles are assigned privately and cannot be created through public
registration. Set the following server-only variables, then run this command
from the repository root:

```bash
ADMIN_NAME="Your Name" ADMIN_EMAIL=you@example.com ADMIN_PASSWORD="<strong password>" npm run admin:create --prefix server
```

The command creates the account or promotes the existing account with that
email to admin. Sign in at `/login`, then open `/admin` to review submitted
listings. A seller's listing remains private until you choose **Approve and
publish**.

## Tests and build

```bash
npm run test
npm run build
```

## Product specification pack

The supplied project pack is available in [`docs/project-pack/`](./docs/project-pack/).
It contains the product context, feature specification, proposed API and database
contracts, security and deployment guidance, development roadmap, and Copilot
implementation prompt. These are planning references; the current application
code and this README remain the source of truth for implemented behavior and
configuration.

## Trust boundary

Listing and consultant information must not be represented as a legal guarantee of ownership, title or professional licence unless the exact defined check was performed.
