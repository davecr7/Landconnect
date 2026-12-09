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
copy server\.env.example server\.env
```

Set `MONGODB_URI`, `SESSION_SECRET` and `CLIENT_ORIGIN` in `server/.env`.

## Run

```bash
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/api/v1/health

## Tests and build

```bash
npm run test
npm run build
```

## Trust boundary

Listing and consultant information must not be represented as a legal guarantee of ownership, title or professional licence unless the exact defined check was performed.
