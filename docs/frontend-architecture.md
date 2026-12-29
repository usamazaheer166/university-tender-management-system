# Frontend Architecture — University Tender Management System

## 1. Architectural Principles

- **Single Shared React Codebase:** One React 19 + TypeScript + Vite + Tailwind CSS v4 application serves Desktop Web, Tablet Web, Mobile Web, and native Android/iOS via Capacitor.
- **Strict Separation of Concerns:** Presentation pages never invoke `axios` directly. All server reads and mutations flow through TanStack Query hooks calling the service adapter (`src/services/adapters/index.ts`).
- **Mock / Real API Isolation:**
  - `src/services/api/`: Real Axios HTTP clients bound to `VITE_API_BASE_URL` (`/api/v1`).
  - `src/services/mocks/`: Isolated development-only stateful mock services matching identical TypeScript signatures.
  - `src/services/adapters/`: Single environment-driven switch (`env.useMockApi`). Production builds enforce `VITE_USE_MOCK_API === 'true'` opt-in only and never silently substitute fake data.
- **Confidentiality & Backend Authority:**
  - Frontend route guards (`ProtectedRoute`) improve UX only; Developer B's NestJS guards enforce actual RBAC and record-level ownership.
  - Financial proposal fields are hidden in Committee evaluation views until backend opening events confirm `stage === 'FINANCIAL'` and `status === 'COMPLETED'`.
  - Bid totals are computed/validated on the server using decimal arithmetic rather than trusting browser floating-point math.
  - Immutable bid submission receipts are rendered exclusively after server confirmation.

## 2. Technology Stack

| Layer | Choice |
|---|---|
| Framework | React 19 + TypeScript 5.7 (strict mode) |
| Bundler | Vite 6 with manual vendor chunk splitting |
| Styling | Tailwind CSS v4 + custom institutional tokens (`navy`, `teal`, `slate`) |
| Routing | React Router v7 with route-level `React.lazy()` code splitting |
| Server State | TanStack Query v5 (`staleTime: 30s`, centralized cache invalidation) |
| HTTP Client | Axios with Bearer auth interceptor & 401 session-expiry event bus |
| Forms & Validation | React Hook Form + Zod (`@utms/validation`) |
| Motion | Motion (`motion/react`) wrapped in `<MotionConfig reducedMotion="user">` |
| Charts | Recharts (`AreaChart`, `BarChart`, `PieChart`) |
| Mobile Packaging | Capacitor 7 (`@capacitor/core`, `android`, `ios`, `status-bar`, `keyboard`, `push-notifications`, `app`) |
| Testing | Vitest + React Testing Library + Playwright |

## 3. Directory Blueprint

- `packages/shared-types/src/index.ts`: Single source of truth for all roles, permissions, status enums, DTOs, and response envelopes shared with Developer B.
- `packages/validation/src/index.ts`: Shared Zod schemas for login, vendor registration, password reset, procurement requests, tender authoring, vendor profiles, conflict declarations, and contract creation.
- `apps/web/src/components/ui/`: Reusable accessible design system primitives (`Button`, `Badge`, `StatusBadge`, `Card`, `Input`, `Textarea`, `Select`, `Modal`, `ConfirmDialog`, `DataTable`, `FileUploadDropzone`, `WorkflowStepper`, `ActivityTimeline`, `Tabs`, `ToastProvider`, `PageSkeleton`, `EmptyState`, `ErrorState`, `PermissionDeniedState`, `StatCard`, `SpotlightCard`, `AnimatedCounter`).
- `apps/web/src/components/layout/`: `PublicLayout` (marketing/public portal) and `DashboardLayout` (collapsible desktop sidebar, topbar with `Ctrl+K` command palette, mobile slide-over drawer, and mobile bottom navigation bar).
- `apps/web/src/features/`: Feature-sliced modules (`public`, `auth`, `account`, `department`, `procurement`, `vendor`, `committee`, `approver`, `contracts`, `admin`, `reports`).
