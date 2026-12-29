# Roles & Permissions Matrix (Shared Baseline)

| Role Code | Primary Scope | Key Permissions | Record-Level Confidentiality Rule (Backend Enforced) |
|---|---|---|---|
| `PUBLIC_VISITOR` | Public Portal | Read published tenders & published awards | Never sees drafts, internal specs, or any bid data |
| `VENDOR` | Supplier Portal | `tenders:read`, `vendors:profile`, `bids:submit`, `bids:read_own`, `contracts:read` | Sees ONLY own company profile & own bids; zero competitor visibility |
| `DEPARTMENT_REP` | Own Department | `requests:read`, `requests:create`, `tenders:read`, `contracts:read` | Scoped to own university department requests |
| `PROCUREMENT_OFFICER` | Central Procurement | `requests:review`, `requests:convert`, `tenders:*`, `vendors:verify`, `bids:open`, `contracts:manage`, `reports:*` | Cannot bypass controlled opening/evaluation |
| `COMMITTEE_MEMBER` | Assigned Committees | `bids:open`, `evaluations:declare_coi`, `evaluations:score_technical`, `evaluations:score_financial`, `evaluations:recommend` | Only assigned tenders; financial scores gated until authorized financial opening |
| `APPROVER` | Executive Approval | `approvals:review`, `approvals:decide`, `awards:create`, `awards:publish`, `reports:*` | Binding approval chain with mandatory reasons & audit timestamps |
| `SUPER_ADMIN` | System Administration | `users:*`, `roles:*`, `departments:*`, `categories:*`, `settings:*`, `audit:read` | Audit logs strictly read-only; sensitive bid access remains explicitly audited |
