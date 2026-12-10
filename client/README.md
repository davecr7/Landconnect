# LandConnect frontend

The React and Vite frontend for LandConnect.

## Development

Run the app from the repository root with `npm run dev`, or start only the
frontend from this directory with `npm run dev`.

Set `VITE_API_URL` to the public API base URL when it differs from the local
default (`http://localhost:5000/api/v1`). This value is bundled into the
browser app, so it must not contain credentials or other secrets.

## Checks

- `npm run build` creates the production bundle.
- `npm run lint` runs Oxlint.
