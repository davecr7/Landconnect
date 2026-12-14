# Feature Specification

## 1. Public homepage
- Responsive navigation: Home, Explore Lands, Consultants, Community, About.
- Login and Register actions.
- Hero section with property search.
- Featured and recently added approved listings.
- How LandConnect works.
- Explanation of document review and its limitations.
- AI assistant entry point.
- Footer with contact and social links.
- Search submits to Explore with query parameters.

The consultant directory accepts profile submissions from registered users. Profiles remain private until reviewed by a moderator/admin; only approved profiles appear publicly. Owners can check review feedback and update/resubmit their profiles. Community functionality should not be represented as supported unless it is implemented.

## 2. Marketplace / Explore
- Show approved and published listings only.
- Search title, description, and location.
- Filters: state, city/area, minimum/maximum price, land size, land type, verification status.
- Sort: newest, price low-to-high, price high-to-low.
- Pagination or incremental loading.
- Clear filter action.
- Responsive list/grid layout.
- Loading, empty, and error states.

## 3. Property cards
Display main image, title, location, price in NGN, land size, seller display name, listing status, and document-review status. Do not display private seller information or private document files.

## 4. Property details
- Image gallery.
- Title, description, price, land size and type.
- Location and map preview.
- Public verification/review status with explanatory text.
- Seller public profile.
- Contact/message seller action for authenticated users.
- Report listing action.
- Related listings if available.

## 5. Buyer capabilities
- Register/login and manage profile.
- Browse, search, filter and sort.
- View property details and map location.
- Save/unsave listings (wishlist).
- Start or continue a conversation with seller.
- Report suspicious or misleading listings.
- View notifications and conversations.

## 6. Seller capabilities
- Create, edit, archive and mark own listings as sold.
- Upload multiple property images to Cloudinary.
- Enter title, description, price, land size/unit, land type, state, city/area, address description, and map coordinates.
- Submit supporting documents through a private upload flow.
- View document-review status and admin notes intended for the seller.
- View and respond to enquiries.
- Sellers may only modify their own listings.

## 7. Land-document review
Suggested statuses:
- not_submitted
- pending
- under_review
- more_information_required
- verified
- rejected

Workflow:
1. Seller submits a listing and optionally submits supporting documents.
2. Seller submits a verification request and document metadata/files.
3. Admin reviews the request.
4. Admin can approve, reject with reason, or request more information.
5. System records reviewer, timestamp, decision, and notes.
6. Listing displays a clear status label.

Potential document types include C of O, Deed of Assignment, survey plan, Governor's Consent where applicable, and other relevant supporting documents. Do not assume every document applies to every property.

**Critical:** Uploaded documents are evidence for review, not proof of authenticity. Admin review is not a guarantee of title or ownership. Restrict document access to the submitting seller and authorized admins. Do not expose private document URLs in public API responses.

## 8. Interactive map
- Use Leaflet with OpenStreetMap tiles.
- Store latitude and longitude for each listing.
- Display markers for published listings with valid coordinates.
- Marker popup shows a small public listing preview and link.
- Map results respond to active filters where feasible.
- Seller can select/confirm a pin when creating a listing.
- Do not reveal private seller addresses or sensitive data.
- Respect the tile provider's usage policy; do not assume unlimited free production usage.

## 9. Messaging
- Authenticated buyer can start a conversation from a property page.
- Conversation is associated with a property and includes buyer and seller.
- Text messages with sender, timestamp, and read state.
- Conversation list and message history.
- Socket.IO real-time updates; REST endpoints should support initial history and fallback.
- Validate conversation membership on every read/write.
- Add report/block or moderation pathway.
- Do not allow users to message themselves.
- Prevent duplicate conversations for the same buyer/seller/property combination where practical.

## 10. AI assistant
- Chat widget available on public pages.
- Explain platform usage, common terminology, verification statuses, and general land-buying process.
- Help users search existing LandConnect listings using structured filters.
- Listing results must come from the database; never invent listings, prices, or availability.
- Send AI requests through Express only; keep API key server-side.
- Add rate limits, input limits, safe error handling, and usage controls.
- Make clear that AI responses are informational, not legal advice or title verification.
- If uncertain, say so and direct users to qualified professionals.

## 11. Admin dashboard
- Overview metrics: users, listings, pending listings, verification requests, reports.
- User management: view, suspend/reactivate accounts.
- Listing moderation: approve, reject with reason, unpublish.
- Verification queue: view private submitted documents, request more information, approve/reject.
- Report management.
- Consultant profile management if consultants are enabled.
- Audit log for sensitive admin actions.
- Admin role must be assigned securely, never through public registration.

## 12. Authentication and profiles
- Registration, login, logout, current-user endpoint.
- Password hashing with bcrypt.
- Password reset flow.
- Profile editing and avatar.
- Secure HTTP-only cookies; configure secure, sameSite, CORS and CSRF protections appropriately for Vercel/Render deployment.
- Server-side authorization for all protected operations.
