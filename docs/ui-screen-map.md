# UI Screen Map & Route Inventory

Complete route mapping for Developer A's frontend and Developer B's backend permission review.

| Area | Screen | Route | Authorized Roles |
|---|---|---|---|
| **Public Portal** | Landing Page | `/` | Public |
| | Tender Listing (Search, Filters, Cards/Table) | `/tenders` | Public |
| | Tender Details & Public Attachments | `/tenders/:id` | Public |
| | Public Award Notices | `/awards` | Public |
| | Award Notice Details | `/awards/:id` | Public |
| | Public Help & FAQ | `/public-help` | Public |
| **Authentication** | Login | `/login` | Public |
| | Vendor Self-Registration | `/register` | Public |
| | Email Verification Status | `/verify-email` | Public |
| | Forgot Password | `/forgot-password` | Public |
| | Reset Password | `/reset-password` | Public |
| | Account Pending Approval | `/account-pending` | Public / Pending |
| | Account Suspended | `/account-suspended` | Public / Suspended |
| | Session Expired | `/session-expired` | Public |
| | Access Denied | `/access-denied` | All |
| | Not Found (404) | `/404` | All |
| **Shared Account** | Profile, Edit Profile, Change Password & Scope | `/profile` | Authenticated |
| | Notification Center & Channel Preferences | `/notifications` | Authenticated |
| | Document Repository (Upload & Authorized Download) | `/documents` | Authenticated |
| | Help & FAQ | `/help` | Authenticated |
| **Super Admin** | Admin Overview Dashboard | `/admin` | `SUPER_ADMIN` |
| | User Management (List, Create, Edit, Roles, Suspend) | `/admin/users` | `SUPER_ADMIN` |
| | Roles & Permissions Matrix | `/admin/roles` | `SUPER_ADMIN` |
| | Department Management | `/admin/departments` | `SUPER_ADMIN` |
| | Vendor Verification & Directory | `/admin/vendors` | `SUPER_ADMIN`, `PROCUREMENT_OFFICER` |
| | Tender Categories | `/admin/categories` | `SUPER_ADMIN` |
| | System Settings | `/admin/settings` | `SUPER_ADMIN` |
| | Immutable Read-Only Audit Logs | `/admin/audit-logs` | `SUPER_ADMIN` |
| **Procurement** | Procurement Officer Dashboard | `/procurement` | `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| | Procurement Request Inbox | `/procurement/requests` | `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| | Request Review & Convert to Tender | `/procurement/requests/:id` | `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| | Tender Management List | `/procurement/tenders` | `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| | 13-Step Tender Creation Wizard | `/procurement/tenders/new` | `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| | Edit Tender Wizard | `/procurement/tenders/:id/edit` | `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| | Tender Administration (Publish/Amend/Extend/Suspend/Cancel/Close) | `/procurement/tenders/:id` | `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| **Department** | Department Dashboard | `/department` | `DEPARTMENT_REP`, `SUPER_ADMIN` |
| | Create Procurement Request | `/department/requests/new` | `DEPARTMENT_REP`, `SUPER_ADMIN` |
| | My Procurement Requests | `/department/requests` | `DEPARTMENT_REP`, `SUPER_ADMIN` |
| | Request Detail, Comments & Status Timeline | `/department/requests/:id` | `DEPARTMENT_REP`, `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| **Vendor** | Vendor Dashboard | `/vendor` | `VENDOR` |
| | Company Profile | `/vendor/profile` | `VENDOR` |
| | Verification Documents | `/vendor/verification` | `VENDOR` |
| | Browse & Save Tenders (with Backend Eligibility) | `/vendor/tenders` | `VENDOR` |
| | Two-Envelope Bid Workspace & Submission Receipt | `/vendor/bids/workspace/:tenderId` | `VENDOR` |
| | My Bids (Draft / Submitted / Withdrawn) | `/vendor/bids` | `VENDOR` |
| | Bid Detail & Receipt / Withdrawal | `/vendor/bids/:id` | `VENDOR` |
| **Committee** | Committee Dashboard | `/committee` | `COMMITTEE_MEMBER`, `SUPER_ADMIN` |
| | Assigned Tenders | `/committee/tenders` | `COMMITTEE_MEMBER`, `SUPER_ADMIN` |
| | Conflict-of-Interest Declarations | `/committee/conflicts` | `COMMITTEE_MEMBER`, `SUPER_ADMIN` |
| | Bid Opening Records (Technical / Financial Stages) | `/committee/opening` | `COMMITTEE_MEMBER`, `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| | Technical, Financial, Comparison & Recommendation | `/committee/evaluations` | `COMMITTEE_MEMBER`, `SUPER_ADMIN` |
| **Approver** | Approver Dashboard | `/approver` | `APPROVER`, `SUPER_ADMIN` |
| | Approval Queue | `/approver/queue` | `APPROVER`, `SUPER_ADMIN` |
| | Evaluation Report Review & Decision + Award Creation | `/approver/reviews/:id` | `APPROVER`, `SUPER_ADMIN` |
| | Awards & Published Notices | `/approver/awards` | `APPROVER`, `PROCUREMENT_OFFICER`, `SUPER_ADMIN` |
| **Contracts** | Contract List & Create from Award | `/contracts` | Authenticated (scoped) |
| | Contract Detail, Milestones, Docs, Variations & Performance | `/contracts/:id` | Authenticated (scoped) |
| **Reports** | Reports & Analytics (7 Registers + Charts + Exports) | `/reports` | `SUPER_ADMIN`, `PROCUREMENT_OFFICER`, `APPROVER`, `DEPARTMENT_REP` |
