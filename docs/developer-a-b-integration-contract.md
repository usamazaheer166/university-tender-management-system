# Developer A & Developer B Integration Contract

**Project:** University Tender Management System (UTMS)  
**Developer A (Frontend + Capacitor Mobile):** `apps/web`, `packages/shared-types`, `packages/validation`  
**Developer B (Backend + PostgreSQL + NestJS):** `apps/api`, `prisma/`

---

## 1. Base URLs & API Versioning

| Setting | Development Value | Production Example |
|---|---|---|
| Frontend Base URL | `http://localhost:5173` | `https://tenders.university.edu` |
| Backend Base URL | `http://localhost:3000` | `https://api.tenders.university.edu` |
| API Prefix & Version | `/api/v1` | `/api/v1` |
| Frontend Env Var | `VITE_API_BASE_URL=http://localhost:3000/api/v1` | `VITE_API_BASE_URL=https://api.tenders.university.edu/api/v1` |

---

## 2. Authentication & Session Handling

- **Mechanism:** JWT Bearer access tokens + secure refresh token rotation (`POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`).
- **Headers:**
  - `Authorization: Bearer <accessToken>`
  - `Content-Type: application/json`
  - `Accept: application/json`
- **Session Expiration:** Any `401 Unauthorized` response on protected endpoints triggers the frontend `utms:session-expired` event, clears stored tokens, and redirects cleanly to `/session-expired`.
- **Account Status Codes:**
  - `403` with `error.code = "ACCOUNT_PENDING_APPROVAL"` routes to `/account-pending`.
  - `403` with `error.code = "ACCOUNT_SUSPENDED"` routes to `/account-suspended`.

---

## 3. Standard JSON Envelopes (PDF Section 10)

### Single Resource
```json
{
  "data": { "id": "uuid", "referenceNumber": "UNI/PROC/2026/041", "status": "OPEN" },
  "meta": { "requestId": "req-uuid", "timestamp": "2026-12-29T10:00:00Z" }
}
```

### Paginated List
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 48,
    "totalPages": 3
  },
  "meta": { "requestId": "req-uuid" }
}
```

### Error Response
```json
{
  "error": {
    "code": "DEADLINE_EXPIRED",
    "message": "Server-enforced submission deadline has passed.",
    "statusCode": 400,
    "details": {
      "estimatedBudget": ["Must be a positive decimal amount"]
    }
  },
  "meta": { "requestId": "req-uuid" }
}
```

---

## 4. Query Parameters: Pagination, Filtering & Sorting

- `page` (1-indexed integer, default `1`)
- `pageSize` (integer, default `12`–`20`, max `100`)
- `search` (case-insensitive keyword filter)
- `sortBy` (whitelisted field name e.g. `published`, `deadline`, `createdAt`)
- `sortOrder` (`asc` | `desc`)
- `status`, `departmentId`, `categoryId`, `dateFrom`, `dateTo`, `severity`

---

## 5. Date, Time & Monetary Precision

- **Dates/Timestamps:** All API fields MUST be ISO 8601 UTC strings (`YYYY-MM-DDTHH:mm:ssZ`). Frontend renders localized readable dates while showing authoritative server deadlines clearly.
- **Monetary Values:** Always transmitted as decimal strings (`"408000.00"`), NEVER raw IEEE-754 floats. Authoritative bid line totals, taxes, and grand totals are computed and validated by Developer B's backend.

---

## 6. File Upload & Authorized Download Flow

1. Frontend calls `POST /api/v1/documents/upload-intent` with `{ fileName, mimeType, sizeBytes, relatedEntityType, relatedEntityId, documentType, accessScope }`.
2. Backend validates allowlist MIME/extension/size and returns `{ uploadUrl, documentId, storageKey }`.
3. Frontend streams the file to `uploadUrl` (tracking `onUploadProgress`).
4. Frontend calls `POST /api/v1/documents/complete` with `{ documentId }` so backend verifies checksum/scan status and persists metadata.
5. Downloads NEVER use guessable public URLs; frontend requests `GET /api/v1/documents/:id/download` and receives a short-lived signed URL after backend RBAC + confidentiality verification and audit logging.

---

## 7. Shared Roles, Permissions & Workflow Status Enums

All exact TypeScript unions live in `packages/shared-types/src/index.ts` and match PDF Sections 2 & 6:
- **Roles:** `VENDOR`, `DEPARTMENT_REP`, `PROCUREMENT_OFFICER`, `COMMITTEE_MEMBER`, `APPROVER`, `SUPER_ADMIN`.
- **Procurement Request Statuses:** `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `CHANGES_REQUESTED`, `RESUBMITTED`, `APPROVED`, `REJECTED`, `CONVERTED_TO_TENDER`.
- **Tender Statuses:** `DRAFT`, `PENDING_APPROVAL`, `SCHEDULED`, `PUBLISHED`, `OPEN`, `CLOSED`, `OPENING`, `UNDER_EVALUATION`, `PENDING_AWARD_APPROVAL`, `AWARDED`, `CONTRACT_ACTIVE`, `COMPLETED`, `CANCELLED`, `SUSPENDED`.
- **Bid Statuses:** `DRAFT`, `SUBMITTED`, `RECEIVED_LOCKED`, `OPENED`, `UNDER_TECHNICAL_EVALUATION`, `TECHNICALLY_QUALIFIED`, `TECHNICALLY_DISQUALIFIED`, `FINANCIAL_EVALUATION`, `ACCEPTED`, `UNSUCCESSFUL`, `WITHDRAWN`, `REJECTED`.
- **Approval Statuses:** `RECOMMENDATION_PREPARED`, `SUBMITTED_FOR_APPROVAL`, `APPROVED`, `REJECTED`, `RETURNED_FOR_REVISION`, `AWARD_PUBLISHED`.

---

## 8. CORS & Environment Variables

### Developer B CORS Allowlist
- Local Web: `http://localhost:5173`
- Capacitor Android: `https://localhost`
- Capacitor iOS: `capacitor://localhost`
- Production Web: institutional domain over HTTPS
- Allowed Headers: `Authorization`, `Content-Type`, `Accept`
- Allowed Methods: `GET`, `POST`, `PATCH`, `PUT`, `DELETE`, `OPTIONS`

### Required Frontend Environment Variables (`apps/web/.env`)
- `VITE_API_BASE_URL`
- `VITE_APP_NAME`
- `VITE_UNIVERSITY_NAME`
- `VITE_USE_MOCK_API` (`false` for live integration & production)
- `VITE_DEFAULT_TIMEZONE`
- `VITE_MAX_UPLOAD_MB`
