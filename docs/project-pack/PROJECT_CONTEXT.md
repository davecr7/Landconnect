# Project Context

## Product
**Name:** LandConnect

**Category:** Real estate / land marketplace

**Initial market:** Nigeria
**Primary goal:** Help people discover land listings, connect with sellers, and understand the status of supporting property documents.

## User roles
- **Registered user:** Can browse, save, enquire, and maintain a profile.
- **Buyer:** A registered user interested in land; can search, save listings, and message sellers.
- **Seller:** A registered user who can create and manage land listings, upload supporting documents, and respond to enquiries.
- **Admin:** A separately assigned privileged role that moderates users/listings and reviews submitted documents.

A registered account may perform both buyer and seller activities. Do not force a user to choose a permanent buyer-or-seller account type.

## Core product areas
1. Public homepage and navigation.
2. Explore/search/filter land listings.
3. Property detail pages.
4. Buyer and seller account experiences.
5. Land-document submission and administrative review workflow.
6. Interactive map showing public listing locations.
7. Buyer-seller messaging.
8. AI assistant for platform guidance and property discovery.
9. Admin dashboard for moderation and operational oversight.

## Hosting and integrations
- React frontend hosted on Vercel.
- Express API hosted on Render.
- MongoDB Atlas database.
- Cloudinary for property images.
- Leaflet and OpenStreetMap for map display.
- Socket.IO for real-time messaging.
- AI provider called only from the backend.

## Design direction
Create a polished, credible, modern property marketplace. Avoid generic AI-looking layouts, excessive gradients, oversized rounded cards, and decorative clutter. Prioritize strong typography, clear spacing, restrained colors, realistic property imagery, intuitive navigation, and excellent mobile responsiveness. Keep visual consistency across public pages and dashboards.

## Scope discipline
The first release is a basic marketplace with the five selected differentiators: land verification workflow, interactive map, messaging, AI assistant, and admin dashboard. Do not add payments, escrow, automated legal certification, AI valuation, subscriptions, native mobile apps, or VR tours in the MVP.

## Important trust limitation
LandConnect can collect documents and record an administrative review status. The platform must not represent its own review as a government title search, legal opinion, survey validation, or guarantee of ownership. Provide clear disclaimers and refer complex legal/title questions to qualified Nigerian property professionals and relevant authorities.
