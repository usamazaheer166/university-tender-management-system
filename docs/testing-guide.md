# Testing Guide — University Tender Management System

## 1. Automated Test Stack

- **Unit & Integration Component Tests:** Vitest + React Testing Library + `@testing-library/jest-dom` + `@testing-library/user-event` (`apps/web/src/test/criticalJourneys.test.tsx`)
- **End-to-End & Responsive Viewport Tests:** Playwright (`apps/web/e2e/critical-journeys.spec.ts`)
- **Static Verification:** TypeScript strict compiler (`tsc --noEmit`) across `@utms/shared-types`, `@utms/validation`, and `@utms/web`.

## 2. Running Tests

```bash
# TypeScript strict check across all monorepo packages
npm run typecheck

# Vitest unit & critical journey integration tests
npm run test

# Production Vite build check
npm run build

# Playwright E2E (install browsers once via: npx playwright install chromium)
npm run test:e2e
```

## 3. Covered Critical Journeys & Negative Scenarios

1. **Public Visitor Search & Confidentiality:** Searches public tenders, verifies `DRAFT` tenders are excluded from public listings.
2. **Unauthorized Access Guard:** Verifies unauthenticated navigation to `/admin` redirects to `/login`.
3. **Invalid Form Validation:** Verifies React Hook Form + Zod field-level error messages on login, procurement requests, and vendor registration.
4. **Vendor Journey & Receipt:** Verifies vendor sees only own bids (zero competitor exposure) and receives a backend-generated `RCPT-2026-*` receipt upon submission.
5. **Department → Procurement Conversion:** Verifies creating a procurement request, approving with reason, and converting to a Tender Draft.
6. **Committee → Approver Workflow:** Verifies Conflict-of-Interest declaration, recommendation lock, and Approver decision recording.
7. **Contracts & Admin Audit Logs:** Verifies contract milestone acceptance progress update and read-only audit log + report register queries.
8. **Upload Security Rejection:** Verifies `FileUploadDropzone` rejects disallowed file extensions (`.exe`) with accessible inline feedback.
9. **UX Fallbacks:** Verifies `EmptyState` and `ErrorState` render properly with `role="alert"`.
10. **Responsive Overflow Check:** Playwright verifies zero horizontal overflow at `360px` mobile width.

## 4. Real Backend Integration Verification (Developer A + Developer B)

When Developer B's NestJS backend is running locally:
1. Set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL=http://localhost:3000/api/v1` in `apps/web/.env`.
2. Restart `npm run dev`.
3. Execute Journeys A–H from the integration plan against live PostgreSQL data, verifying real HTTP `401/403/400` responses, server-clock deadline rejection, and signed document downloads.
