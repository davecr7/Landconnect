# Deployment Plan

## Services
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Images: Cloudinary
- Maps: Leaflet + OpenStreetMap tiles
- Messaging: Socket.IO hosted with the Express server
- AI: server-side provider API

## Environment variables

### Client
```env
VITE_API_URL=https://your-render-service.onrender.com
```
Only public configuration belongs in frontend variables. Never put secrets in `VITE_` variables.

### Server
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=
CLIENT_URL=https://your-vercel-app.vercel.app
COOKIE_SECRET=
JWT_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
AI_API_KEY=
```

Use the exact variables required by the selected libraries. Do not invent fallback production secrets. Generate strong unique secrets and configure them in Render's environment settings.

## Deployment checklist
1. Create MongoDB Atlas database and allow only required network access.
2. Configure Cloudinary and upload presets/credentials securely.
3. Deploy Express backend to Render.
4. Set backend environment variables.
5. Confirm health endpoint and database connection.
6. Deploy React frontend to Vercel.
7. Set `VITE_API_URL` to the Render API URL.
8. Configure backend CORS for the exact Vercel origin.
9. Configure cookie domain, Secure, SameSite and credentials for cross-origin deployment.
10. Test login, listing creation, uploads, map, messaging and admin review in production.
11. Configure custom domains if available.
12. Review logs and error monitoring.

## Notes
- Socket.IO requires a hosting configuration that supports persistent WebSocket connections.
- Confirm the chosen Render service type and plan support the expected traffic and connection behaviour.
- Respect Cloudinary and OpenStreetMap service terms and usage limits.
- Do not commit `.env` files.
