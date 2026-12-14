# LandConnect

A Nigerian land marketplace connecting buyers and sellers, with land-document review workflows, interactive maps, messaging, an AI assistant, and administration tools.

## Planned stack
- Frontend: React + Vite, React Router, Tailwind CSS
- Backend: Node.js + Express
- Database: MongoDB Atlas + Mongoose
- Authentication: secure HTTP-only cookie sessions or JWT in HTTP-only cookies; bcrypt password hashing
- Images: Cloudinary
- Maps: Leaflet + OpenStreetMap
- Real-time messaging: Socket.IO
- AI: server-side LLM API integration
- Hosting: Vercel (frontend), Render (backend)

## Getting started
This repository is a project specification pack, not a generated application. Ask GitHub Copilot to follow `COPILOT_MASTER_PROMPT.md` and implement the project incrementally.

Suggested repository structure:
```text
landconnect/
  client/
  server/
  docs/
  README.md
  PROJECT_CONTEXT.md
  FEATURES.md
  DATABASE_SCHEMA.md
  API_DOCUMENTATION.md
  DEVELOPMENT_ROADMAP.md
  SECURITY.md
  DEPLOYMENT.md
  COPILOT_MASTER_PROMPT.md
```

## Product principles
1. Build a reliable core marketplace before adding polish.
2. A user can act as both buyer and seller; admin is a separately assigned role.
3. Never claim that a document upload or platform review guarantees legal ownership.
4. Do not expose private verification documents or secrets publicly.
5. Use responsive, accessible interfaces and clear loading, empty, success, and error states.
