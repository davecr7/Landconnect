# 03 -- UX, Navigation and Pages

## 1. Design direction

Use a modern, professional real estate visual language. The community
experience is part of the product, but the interface should remain clear
and property-focused rather than copying GitHub's appearance.

Design qualities: - Clean typography and generous spacing. - Strong
property photography. - Clear price, location and land-size hierarchy. -
Neutral base palette with one consistent accent colour. - Responsive
layouts, especially for Android phones. - Accessible contrast, focus
states and form labels. - Avoid clutter, misleading badges and fake
scarcity.

## 2. Primary navigation

Public navigation: - Home - Explore Lands - Consultants - Community -
Sign in / Join

Authenticated navigation: - Home - Explore - Sell Land - Consultants -
Community - Messages / Enquiries - Saved - Profile menu

Admin navigation is separate and permission-protected.

## 3. Page requirements

### Home

-   Short value proposition and primary search.
-   Featured/recent listings with transparent status.
-   Browse by location.
-   Consultant discovery.
-   Community highlights.
-   Clear calls to action for buyers and sellers.

### Explore Lands

-   Search field.
-   Filters for state, city/area, price range and land size.
-   Sort options.
-   Paginated property cards.
-   Loading, empty and error states.
-   Filters reflected in URL query parameters where practical.

### Property detail

-   Image gallery.
-   Title, asking price, location, land size and description.
-   Seller profile link.
-   Listing date and status.
-   Enquiry action.
-   Report action.
-   Clear seller-provided-information and due-diligence notice.
-   No unsupported claim that the land is legally safe or
    title-verified.

### Sell Land

-   Multi-step or clearly grouped form.
-   Required fields with examples.
-   Image uploader with preview, reorder and remove.
-   Draft save.
-   Preview before publishing.
-   Explain review status and prohibited misleading claims.

### Consultants

-   Search/filter by expertise and service area.
-   Consultant cards with factual profile details.
-   Clear status labels explaining what has been checked.
-   Profile detail and consultation request form.

### Community

-   Feed of posts.
-   Create post.
-   Comments and reactions.
-   Report controls.
-   Topic tags such as buying, selling, documentation, location,
    property development.
-   Moderation states should be clear to the author.

### Dashboard

-   My listings and their statuses.
-   Enquiries received/sent.
-   Saved properties.
-   Consultant requests.
-   Profile completion and account settings.

### Admin

-   Moderation queue.
-   Listing review.
-   User reports.
-   Account actions.
-   Audit history.
-   Verification evidence should be access-controlled and never publicly
    exposed.

## 4. Core user journeys

### Buyer journey

1.  Visit home.
2.  Search for a location or browse filters.
3.  Open a listing.
4.  Review available information and due-diligence notice.
5.  Save listing or submit an enquiry.
6.  Optionally request a consultant.
7.  Continue independent checks before any payment or agreement.

### Seller journey

1.  Register and complete profile.
2.  Choose Sell Land.
3.  Enter property facts and upload images.
4.  Preview and submit.
5.  Respond to review requests if any.
6.  Publish when approved under platform rules.
7.  Manage enquiries and update listing status.

### Consultant journey

1.  Register.
2.  Complete consultant profile.
3.  Submit any requested credential evidence through a private workflow.
4.  Receive a clearly described profile status.
5.  Receive consultation requests.
6.  Respond and manage requests.

### Community journey

1.  Browse discussions.
2.  Sign in to participate.
3.  Create a post or comment.
4.  React or follow relevant discussions/users when feature is
    implemented.
5.  Report suspicious or harmful content.

## 5. Reusable UI components

-   Header and mobile navigation
-   Footer
-   Search bar and filter panel
-   Property card and property gallery
-   Price and location display
-   Status label with explanatory text
-   Profile card
-   Consultant card
-   Post card
-   Comment list and composer
-   Enquiry form
-   Image uploader
-   Pagination
-   Confirmation dialog
-   Toast/alert
-   Skeleton/loading state
-   Empty state
-   Form field and validation message

## 6. Content and trust language

Prefer: - "Seller-provided information" - "Documents submitted for
review" - "Identity checked" only when identity was actually checked -
"Listing reviewed for completeness" when that is all that happened -
"Contact the seller to arrange independent due diligence"

Avoid: - "100% safe land" - "Guaranteed ownership" - "Government
approved" without authoritative evidence and exact scope - "Verified
land" if only the user's identity or listing completeness was checked
