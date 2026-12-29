# University Tender Management System (UTMS)

One unified **University Tender Management System** built as a monorepo with a strict two-developer split:

- **Developer A (Frontend & Capacitor Mobile — THIS DELIVERY):** Complete responsive React + TypeScript + Tailwind CSS frontend (`apps/web`), shared TypeScript contracts (`packages/shared-types`), shared Zod validation schemas (`packages/validation`), Capacitor Android/iOS integration, automated tests, and documentation.
- **Developer B (Backend & Database):** NestJS modular monolith (`apps/api`), PostgreSQL + Prisma ORM, RBAC guards, Swagger/OpenAPI, private object storage, audit logging, and business logic enforcement.

---

## Repository Structure

```text
university-tender-management-system/
├── apps/
│   └── web/                      # Developer A: One React + Vite + Capacitor app
│       ├── src/
│       │   ├── components/       # Design system UI primitives, layouts, route guards
│       │   ├── config/           # Environment & role-based navigation config
│       │   ├── context/          # AuthContext (session, RBAC helpers)
│       │   ├── features/         # All role workspaces & public portal
│       │   ├── lib/              # Formatters, currency, deadline & export helpers
│       │   ├── services/
│       │   │   ├── api/          # Real Axios REST clients (/api/v1)
│       │   │   ├── mocks/        # Isolated dev sandbox mock handlers
│       │   │   ├── adapters/     # Clean VITE_USE_MOCK_API switch boundary
│       │   │   └── native/       # Capacitor StatusBar/Keyboard/Push/DeepLinks
│       │   └── test/             # Vitest + React Testing Library suites
│       ├── e2e/                  # Playwright E2E & responsive tests
│       └── capacitor.config.ts   # Shared Android & iOS mobile packaging config
├── packages/
│   ├── shared-types/             # Shared DTOs, workflow enums & API envelopes
│   └── validation/               # Shared Zod schemas (RHF + backend reference)
├── docs/                         # Architecture, contracts, dependencies & guides
├── .env.example
├── package.json
└── pnpm-workspace.yaml
```

---

## Quick Start (Frontend — Developer A)

### 1. Prerequisites
- Node.js `>= 20.x` (tested on Node `22.14.0`)
- npm `>= 10.x` or pnpm `>= 9.x`

### 2. Install Dependencies
```bash
npm install
# or with pnpm:
pnpm install
```

### 3. Configure Environment
Copy `apps/web/.env.example` to `apps/web/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_APP_NAME=University Tender Management System
VITE_UNIVERSITY_NAME=Meridian State University
VITE_USE_MOCK_API=true
VITE_DEFAULT_TIMEZONE=UTC
VITE_MAX_UPLOAD_MB=25
```

- Set `VITE_USE_MOCK_API=true` for standalone frontend development while Developer B is finishing backend endpoints.
- Set `VITE_USE_MOCK_API=false` and point `VITE_API_BASE_URL` to Developer B's running NestJS server (e.g., `http://localhost:3000/api/v1`) for real end-to-end integration. **Production builds never silently fall back to mock data.**

### 4. Run Development Server
```bash
npm run dev
```
The app runs at `http://localhost:5173`.

### 5. Typecheck, Tests & Production Build
```bash
npm run typecheck
npm run test
npm run build
```

---

## Git Collaboration Workflow (Developer A + Developer B)

| Branch | Purpose | Owner |
|---|---|---|
| `main` | Stable production release | Both (via PR from `develop`) |
| `develop` | Integration branch | Both |
| `feature/frontend` | Developer A frontend + Capacitor work | Developer A |
| `feature/backend` | Developer B NestJS + Prisma work | Developer B |
| `integration` | Combined end-to-end verification before merging to `develop` | Both |

### Merge Checklist
1. Pull latest `develop` and never force-push over your teammate's branch.
2. Coordinate any changes to `packages/shared-types`, `.env.example`, or `docs/developer-a-b-integration-contract.md`.
3. Switch `VITE_USE_MOCK_API=false` and execute all mandatory integration journeys against Developer B's live `/api/v1` server.
4. Run `npm run typecheck`, `npm run test`, and `npm run build` prior to merging.

---

## Documentation Index

- [Frontend Architecture](docs/frontend-architecture.md)
- [Design System](docs/design-system.md)
- [UI Screen Map](docs/ui-screen-map.md)
- [Developer A & B Integration Contract](docs/developer-a-b-integration-contract.md)
- [Developer B API Dependencies](docs/developer-b-api-dependencies.md)
- [Mobile Build Guide (Capacitor Android/iOS)](docs/mobile-build-guide.md)
- [Testing Guide](docs/testing-guide.md)
