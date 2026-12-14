# Database Schema Plan

Use Mongoose models with timestamps (`createdAt`, `updatedAt`) and indexes for common searches. These are proposed fields; refine validation and indexes during implementation.

## User
- name: string, required
- email: string, required, unique, normalized
- passwordHash: string, required
- phone: string, optional
- avatarUrl: string, optional
- role: `user` | `admin` (admin assigned securely)
- accountStatus: `active` | `suspended`
- createdAt, updatedAt

Buyer and seller are capabilities of a normal user, not mutually exclusive roles.

## Property
- seller: ObjectId -> User, required
- title, description
- price: number, required, non-negative
- currency: `NGN`
- landSize: number
- landSizeUnit: e.g. `sqm`, `hectares`, `acres`
- landType: controlled string/enum
- location: { state, city, area, addressDescription? }
- coordinates: { lat, lng }
- images: [{ url, publicId, altText? }]
- listingStatus: `draft` | `pending_approval` | `published` | `rejected` | `sold` | `archived`
- verificationStatus: `not_submitted` | `pending` | `under_review` | `more_information_required` | `verified` | `rejected`
- publishedAt, createdAt, updatedAt

Never return private address details or internal moderation fields to public clients.

## VerificationRequest
- property: ObjectId -> Property
- seller: ObjectId -> User
- documents: [{ documentType, secureStorageKey, originalName, mimeType, sizeBytes, uploadedAt }]
- status: `pending` | `under_review` | `more_information_required` | `verified` | `rejected`
- submittedAt
- reviewedBy: ObjectId -> User (admin)
- reviewedAt
- adminNotes (private)
- sellerVisibleNotes
- decisionHistory: [{ status, admin, note, createdAt }]

LandConnect stores submitted files as authenticated private Cloudinary assets. Do not expose storage identifiers or public asset URLs for sensitive files. The implemented upload accepts PDF, JPEG, PNG, and WebP files and checks file signatures and size. Consider malware scanning before enabling production review workflows.

## Conversation
- participants: [ObjectId -> User] (normally two)
- property: ObjectId -> Property
- lastMessageAt
- createdAt, updatedAt

## Message
- conversation: ObjectId -> Conversation
- sender: ObjectId -> User
- content: string
- readAt: optional date
- createdAt

## Report
- reporter: ObjectId -> User
- property: ObjectId -> Property, optional
- reportedUser: ObjectId -> User, optional
- message: ObjectId -> Message, optional
- reason, details
- status: `open` | `reviewing` | `resolved` | `dismissed`
- reviewedBy, reviewedAt

## Notification
- user: ObjectId -> User
- type, title, body
- relatedEntityType, relatedEntityId
- readAt
- createdAt

## AdminAuditLog
- admin: ObjectId -> User
- action
- targetType, targetId
- metadata (avoid storing secrets or full sensitive documents)
- createdAt

## Optional later
- SavedProperty: user + property unique pair.
- Consultant profile model if consultant directory becomes functional.

## Index recommendations
- User: unique email.
- Property: text index for title/description where supported; compound indexes for listingStatus + location.state + price; seller + createdAt.
- VerificationRequest: status + submittedAt.
- Conversation: participants + lastMessageAt.
- Message: conversation + createdAt.
- Notification: user + readAt + createdAt.
