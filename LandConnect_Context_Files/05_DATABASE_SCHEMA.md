# 05 -- MongoDB Data Model

This is a starting design. Refine it as real use cases become clear. Use
Mongoose schemas with validation, timestamps and indexes.

## 1. User

``` js
{
  _id,
  name: String,
  email: String,              // normalized, unique
  passwordHash: String,       // never expose
  avatar: String,
  bio: String,
  capabilities: [String],     // buyer, seller, consultant
  accountStatus: String,      // active, suspended, deactivated
  createdAt: Date,
  updatedAt: Date
}
```

Do not put raw identity documents, passwords, reset tokens or private
contact information in public profile responses.

## 2. Property

``` js
{
  _id,
  owner: ObjectId,            // ref User
  title: String,
  description: String,
  propertyType: String,       // land for MVP
  price: Number,
  currency: String,           // NGN initially
  location: {
    country: String,
    state: String,
    city: String,
    area: String,
    addressDescription: String
  },
  landArea: {
    value: Number,
    unit: String              // sqm, acre, hectare
  },
  images: [{
    url: String,
    publicId: String,
    caption: String,
    position: Number
  }],
  sellerClaims: {
    titleType: String,        // seller-declared, not platform-verified
    surveyAvailable: Boolean,
    documentationNotes: String
  },
  moderationStatus: String,   // draft, pending_review, published, rejected, removed
  listingStatus: String,      // available, under_offer, sold, archived
  reviewNote: String,
  createdAt: Date,
  updatedAt: Date
}
```

Keep moderation status separate from availability status. A published
listing is not a legal certification.

Suggested indexes: -
`{ moderationStatus: 1, listingStatus: 1, createdAt: -1 }` -
`{ "location.state": 1, "location.city": 1 }` - `{ price: 1 }` -
`{ owner: 1, createdAt: -1 }` - Text index on selected searchable text
fields, if appropriate.

## 3. Enquiry

``` js
{
  _id,
  property: ObjectId,         // ref Property
  buyer: ObjectId,            // ref User
  seller: ObjectId,           // ref User
  message: String,
  status: String,             // new, responded, closed, spam
  createdAt: Date,
  updatedAt: Date
}
```

Ensure the buyer cannot create enquiries against hidden or unavailable
listings. Prevent duplicate spam with rate limits and abuse checks.

## 4. CommunityPost

``` js
{
  _id,
  author: ObjectId,           // ref User
  body: String,
  topics: [String],
  media: [{
    url: String,
    publicId: String
  }],
  visibility: String,         // published, hidden, removed
  editedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## 5. Comment

``` js
{
  _id,
  post: ObjectId,             // ref CommunityPost
  author: ObjectId,           // ref User
  body: String,
  visibility: String,
  createdAt: Date,
  updatedAt: Date
}
```

## 6. Reaction

``` js
{
  _id,
  user: ObjectId,
  targetType: String,         // post or comment
  target: ObjectId,
  reactionType: String,       // like for MVP
  createdAt: Date
}
```

Create a unique compound index on
`{ user: 1, targetType: 1, target: 1 }` to prevent duplicate reactions.

## 7. ConsultantProfile

``` js
{
  _id,
  user: ObjectId,             // ref User
  headline: String,
  biography: String,
  expertise: [String],
  serviceAreas: [String],
  yearsExperience: Number,
  reviewStatus: String,       // not_submitted, pending, reviewed, rejected
  credentialChecks: [{
    checkType: String,
    status: String,
    reviewedAt: Date,
    reviewer: ObjectId
  }],
  createdAt: Date,
  updatedAt: Date
}
```

Store private evidence separately with strict access control and
retention rules. Public status must explain exactly what was checked.

## 8. ConsultationRequest

``` js
{
  _id,
  requester: ObjectId,        // ref User
  consultant: ObjectId,       // ref User or ConsultantProfile
  topic: String,
  message: String,
  preferredContactMethod: String,
  status: String,             // pending, accepted, declined, completed, cancelled
  createdAt: Date,
  updatedAt: Date
}
```

## 9. SavedProperty

``` js
{
  _id,
  user: ObjectId,
  property: ObjectId,
  createdAt: Date
}
```

Unique compound index: `{ user: 1, property: 1 }`.

## 10. Report

``` js
{
  _id,
  reporter: ObjectId,
  targetType: String,         // property, post, comment, user
  target: ObjectId,
  reason: String,
  details: String,
  status: String,             // open, reviewing, actioned, dismissed
  assignedTo: ObjectId,
  resolutionNote: String,
  createdAt: Date,
  updatedAt: Date
}
```

## 11. AuditLog

``` js
{
  _id,
  actor: ObjectId,
  action: String,
  targetType: String,
  target: ObjectId,
  reason: String,
  metadata: Object,           // never store secrets or sensitive documents
  createdAt: Date
}
```

Restrict write access. Audit sensitive admin actions and
security-relevant events.

## 12. Relationships overview

-   User 1 → many Properties
-   User 1 → many CommunityPosts
-   CommunityPost 1 → many Comments
-   User many ↔ many saved Properties through SavedProperty
-   User 1 → optional ConsultantProfile
-   User 1 → many Enquiries as buyer or seller
-   User 1 → many ConsultationRequests
-   User 1 → many Reports
-   Admin actions → AuditLogs

## 13. Data modelling notes

-   Store references for independently queried entities; embed small
    bounded subdocuments such as image metadata.
-   Use pagination and indexes for frequently queried fields.
-   Validate enum values and numeric ranges.
-   Use transactions only where multiple writes must succeed or fail
    together and the deployment supports them.
-   Define deletion, anonymization and retention rules before launch.
