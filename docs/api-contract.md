# API Contract (Baseline v1)

Base URL: `/api/v1`
Swagger UI: `/api/docs`
OpenAPI JSON: `/api/docs-json`

## Standard Response Formats

### Single Item / Action
```json
{
  "data": { "id": "uuid", "..." : "..." },
  "meta": { "requestId": "req-uuid", "timestamp": "2027-01-20T10:00:00.000Z" }
}
```

### Paginated List
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

### Error Response
```json
{
  "error": {
    "code": "FORBIDDEN_RESOURCE",
    "message": "You do not have permission to access this resource.",
    "statusCode": 403,
    "requestId": "req-uuid",
    "timestamp": "2027-01-20T10:00:00.000Z"
  }
}
```

## Module Endpoints Overview

1. **Health**: `GET /api/v1/health`, `GET /api/v1/health/ready`
2. **Auth**: `POST /auth/register-vendor`, `POST /auth/verify-email`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/change-password`, `GET /auth/me`
3. **Users / Roles / Permissions**: `GET/POST /users`, `GET/PATCH /users/:id`, `PATCH /users/:id/status`, `GET/POST /roles`, `PATCH /users/:id/roles`, `GET /permissions`
4. **Departments / Categories**: `GET/POST /departments`, `GET/PATCH /departments/:id`, `GET/POST /tender-categories`, `PATCH /tender-categories/:id`
5. **Procurement Requests**: `GET/POST /procurement-requests`, `GET/PATCH /procurement-requests/:id`, `POST /procurement-requests/:id/submit`, `POST /procurement-requests/:id/request-changes`, `POST /procurement-requests/:id/approve`, `POST /procurement-requests/:id/reject`, `POST /procurement-requests/:id/convert-to-tender`
6. **Tenders**: `GET/POST /tenders`, `GET/PATCH /tenders/:id`, `POST /tenders/:id/publish`, `POST /tenders/:id/amend`, `POST /tenders/:id/extend`, `POST /tenders/:id/suspend`, `POST /tenders/:id/cancel`, `POST /tenders/:id/close`, `GET /tenders/:id/timeline`
7. **Vendors**: `GET /vendors`, `GET/PATCH /vendors/:id`, `POST /vendors/:id/verify`, `POST /vendors/:id/request-info`, `POST /vendors/:id/reject`, `POST /vendors/:id/suspend`, `POST /vendors/:id/reinstate`
8. **Bids**: `POST /tenders/:id/bids`, `GET /my/bids`, `GET /bids/:id`, `PATCH /bids/:id/draft`, `POST /bids/:id/submit`, `POST /bids/:id/withdraw`
9. **Bid Opening**: `POST /tenders/:id/opening-events`, `GET /tenders/:id/opening-events`, `POST /opening-events/:id/record`
10. **Committees & Evaluations**: `GET/POST /committees`, `POST /tenders/:id/committee`, `POST /committees/:id/conflict-declaration`, `POST /bids/:id/evaluations`, `POST /evaluations/:id/finalize`, `POST /tenders/:id/recommendation`
11. **Approvals & Awards**: `GET /approvals`, `POST /approvals/:id/approve`, `POST /approvals/:id/reject`, `POST /approvals/:id/send-back`, `POST /tenders/:id/award`, `POST /awards/:id/publish-notice`
12. **Contracts**: `GET/POST /contracts`, `GET/PATCH /contracts/:id`, `POST /contracts/:id/milestones`, `POST /milestones/:id/deliveries`, `POST /contracts/:id/complete`
13. **Documents**: `POST /documents/upload-intent`, `POST /documents/complete`, `GET /documents/:id/download`
14. **Notifications**: `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`, `GET/PATCH /notifications/preferences`
15. **Reports & Dashboards**: `GET /dashboards/summary`, `GET /reports/tender-register`, `GET /reports/vendor-participation`, `GET /reports/bid-receipts`, `GET /reports/evaluations`, `GET /reports/awards`, `GET /reports/contracts`, `GET /reports/audit-activity`
16. **Audit Logs & Settings**: `GET /audit-logs`, `GET/PATCH /system-settings`
