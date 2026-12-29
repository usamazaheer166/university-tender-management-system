# Architectural & Policy Decisions

## 1. Confirmed Architectural Decisions (M0)

| Decision | Choice | Rationale |
| :--- | :--- | :--- |
| Architecture | NestJS Modular Monolith (`apps/api`) | Matches spec Section 1 & 8; avoids premature microservice complexity while keeping 22 clear domain modules. |
| Monorepo | pnpm workspaces (`apps/*`, `packages/*`) | Single source of truth for `shared-types` between NestJS backend (Developer B) and React/Capacitor frontend (Developer A). |
| Database | PostgreSQL + Prisma ORM + Prisma Migrations | Strict relational integrity, `Decimal` for financial values, UUID primary keys, append-only audit log table. |
| API Versioning & Docs | `/api/v1` global prefix + Swagger/OpenAPI at `/api/docs` | Spec Section 5 & 18; enables Developer A to integrate without guessing DTOs. |
| Response Envelope | `{ data, meta }` for single/action responses; `{ data, pagination }` for lists; `{ error: { code, message, details, requestId, timestamp } }` for errors | Spec Section 10 integration agreement. |
| File Storage | S3-compatible private object storage (MinIO in local Docker, S3 in prod) + `FileObject` metadata in PostgreSQL | Spec Section 3.12 & 8; never store large binary blobs in PostgreSQL; signed short-lived download URLs only after RBAC + resource checks. |
| Timezone & Deadlines | Store all timestamps in UTC (ISO 8601); enforce bid deadlines strictly against backend server UTC clock inside DB transactions | Spec Section 5 & 6; prevents client-clock manipulation and race conditions. |

## 2. Policy Decisions Requiring University / Team Confirmation

Per Spec Section 0 (Page 2), the following defaults are used for initial build and should be confirmed by the university/team before production:

1. **Tender Participation**: External vendors + internal university departments (default).
2. **Evaluation Method**: Configurable two-envelope (technical + financial) or single-envelope criteria with human committee scoring; no AI auto-selection.
3. **Bid Withdrawal & Resubmission**: Permitted before `submissionDeadline` with mandatory reason and versioned audit trail (configurable via `SystemSetting`).
4. **Tender Fees / Payments**: Out of MVP scope unless university requires payment gateway integration.
5. **Digital Signatures**: Out of MVP scope; store approval evidence, timestamps, and actor IDs in `ApprovalDecision` and `AuditLog`.
6. **Public FAQ / Clarifications**: Configurable per tender / `SystemSetting`.
7. **Retention & Malware Scanning**: Upload pipeline includes a `MalwareScanner` interface (ClamAV/provider hook in prod, deterministic validation in dev) and configurable retention settings.
