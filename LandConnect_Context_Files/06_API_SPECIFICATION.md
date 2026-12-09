# 06 -- REST API Specification (Initial Plan)

Base URL: `/api/v1`

All protected routes require authentication. The server must check
ownership and permissions for every protected resource.

## 1. Authentication

  Method   Endpoint                  Purpose          Access
  -------- ------------------------- ---------------- ---------------
  POST     `/auth/register`          Create account   Public
  POST     `/auth/login`             Start session    Public
  POST     `/auth/logout`            End session      Authenticated
  GET      `/auth/me`                Current user     Authenticated
  POST     `/auth/forgot-password`   Request reset    Public
  POST     `/auth/reset-password`    Reset password   Token

## 2. Users

  Method   Endpoint       Purpose
  -------- -------------- ---------------------------------------
  GET      `/users/:id`   Public profile fields
  PATCH    `/users/me`    Update own profile
  DELETE   `/users/me`    Request account deletion/deactivation

Never return password hashes, private tokens or confidential evidence.

## 3. Properties

  ----------------------------------------------------------------------------------
  Method            Endpoint                   Purpose           Access
  ----------------- -------------------------- ----------------- -------------------
  GET               `/properties`              Search published  Public
                                               properties        

  POST              `/properties`              Create            Authenticated
                                               draft/listing     

  GET               `/properties/:id`          View visible      Public/authorized
                                               property          

  PATCH             `/properties/:id`          Edit own property Owner/moderator

  DELETE            `/properties/:id`          Archive/remove    Owner/moderator
                                               own property      

  POST              `/properties/:id/submit`   Submit for review Owner

  POST              `/properties/:id/save`     Save property     Authenticated

  DELETE            `/properties/:id/save`     Unsave property   Authenticated

  GET               `/users/me/properties`     My listings       Owner
  ----------------------------------------------------------------------------------

Example search query:

``` text
GET /api/v1/properties?state=Oyo&minPrice=1000000&maxPrice=20000000&page=1&limit=12&sort=newest
```

Validate all query parameters. Enforce a maximum page size (for example,
50).

## 4. Enquiries

  Method   Endpoint                      Purpose
  -------- ----------------------------- ---------------------------------
  POST     `/properties/:id/enquiries`   Send enquiry
  GET      `/enquiries`                  List my sent/received enquiries
  GET      `/enquiries/:id`              View authorized enquiry
  PATCH    `/enquiries/:id`              Update status/respond

Only enquiry participants and authorized moderators can access an
enquiry.

## 5. Community

  Method   Endpoint                 Purpose
  -------- ------------------------ --------------------
  GET      `/posts`                 Paginated feed
  POST     `/posts`                 Create post
  GET      `/posts/:id`             View post
  PATCH    `/posts/:id`             Edit own post
  DELETE   `/posts/:id`             Delete own post
  GET      `/posts/:id/comments`    List comments
  POST     `/posts/:id/comments`    Add comment
  PATCH    `/comments/:id`          Edit own comment
  DELETE   `/comments/:id`          Delete own comment
  POST     `/posts/:id/reactions`   React
  DELETE   `/posts/:id/reactions`   Remove reaction

## 6. Consultants

  Method   Endpoint                       Purpose
  -------- ------------------------------ -----------------------------
  GET      `/consultants`                 Search consultant directory
  POST     `/consultants/profile`         Create/update own profile
  GET      `/consultants/:id`             View public profile
  POST     `/consultants/:id/requests`    Request consultation
  GET      `/consultation-requests`       List own requests
  PATCH    `/consultation-requests/:id`   Respond/update status

## 7. Reports and moderation

  Method   Endpoint                         Purpose                    Access
  -------- -------------------------------- -------------------------- ---------------
  POST     `/reports`                       Report content/user        Authenticated
  GET      `/admin/reports`                 Moderation queue           Moderator
  PATCH    `/admin/reports/:id`             Resolve report             Moderator
  PATCH    `/admin/properties/:id/review`   Review listing             Moderator
  PATCH    `/admin/users/:id/status`        Suspend/reactivate         Admin
  GET      `/admin/audit-logs`              Review sensitive actions   Admin

## 8. Uploads

Prefer a server-mediated signed upload flow or server-side upload
service: - `POST /uploads/signature` -- authenticated user requests a
constrained upload signature. - Client uploads directly to the image
provider using the short-lived signature. - Server verifies
ownership/asset metadata before associating the asset with a listing.

Validate allowed MIME types, file size, dimensions where appropriate,
and ownership. Do not trust filename extensions or client-supplied MIME
alone.

## 9. Response and status conventions

-   `200` -- successful read/update
-   `201` -- created
-   `204` -- successful deletion with no body
-   `400` -- invalid request
-   `401` -- unauthenticated
-   `403` -- authenticated but forbidden
-   `404` -- not found or intentionally concealed
-   `409` -- conflict
-   `422` -- semantically invalid input
-   `429` -- rate limited
-   `500` -- unexpected server error

Use a consistent JSON envelope. Avoid returning internal errors or stack
traces.

## 10. API implementation checklist

For every endpoint: - Define authentication requirement. - Define
authorization/ownership rule. - Validate path, query and body. - Define
success and error responses. - Add rate limits where abuse is
possible. - Add tests for allowed and denied access. - Add pagination to
collection endpoints. - Avoid leaking private fields.
