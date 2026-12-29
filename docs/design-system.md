# Design System — University Tender Management System

## 1. Visual Identity & Reference Synthesis

Our design language synthesizes modern enterprise SaaS clarity into a single authoritative university procurement aesthetic:

- **Linear / Vercel influence:** Quiet chrome, collapsible dark navy navigation rail, crisp 1px borders (`slate-200`), `Ctrl+K` command palette navigation, high-density structured tables with tabular numerals.
- **Stripe influence:** Institutional deep navy hero & banners, structured trust signals, disciplined spacing on a 4px/8px grid, clear status hierarchy.
- **Aceternity UI / Magic UI influence (selective):** Subtle enterprise grid texture, `SpotlightCard` radial hover lighting on tender cards, and `AnimatedCounter` KPI tickers.
- **shadcn/ui accessibility discipline:** Keyboard-navigable dialogs (Escape key, ARIA roles), visible focus rings (`2px solid #0D9488`), labeled form controls with `role="alert"` validation messages.
- **Motion (`motion/react`):** Wrapped globally in `<MotionConfig reducedMotion="user">` so vestibular-sensitive users automatically get reduced motion.

## 2. Color Tokens

| Token | Hex | Usage |
|---|---|---|
| `navy-950` | `#06101E` | Sidebar, Hero canvas, Public Footer |
| `navy-900` | `#0B192C` | Primary CTA buttons, Reference codes, Key totals |
| `teal-600` | `#0D9488` | Primary institutional accent, active indicators, focus rings |
| `emerald-600` | `#059669` | Open tenders, Approved status, Verified receipts |
| `amber-500` | `#F59E0B` | Closing-soon alerts, Pending approvals, Changes requested |
| `rose-600` | `#E11D48` | Destructive actions, Rejections, Suspended/Cancelled states |
| `slate-50` / `white` | `#F8FAFC` / `#FFFFFF` | App canvas and elevated surface cards |

## 3. Typography

- **Display Headings:** `Plus Jakarta Sans` (tight tracking `-0.02em`)
- **UI Body & Tables:** `Inter` with OpenType tabular numbers (`.tabular-nums`) for all currency amounts, dates, and counts
- **Reference Codes & Receipts:** `JetBrains Mono` (`UNI/PROC/2026/041`, `RCPT-2026-044-8912`, SHA-256 checksums)

## 4. Standard UX States (Implemented Across Data Views)

1. Initial & Skeleton Loading (`PageSkeleton`, `TableSkeleton`)
2. Empty Data & No Search Results (`EmptyState` with reset actions)
3. API & Network Failures (`ErrorState` with retry callback)
4. Permission Denied (`PermissionDeniedState` & `/access-denied`)
5. Destructive Action Confirmations (`ConfirmDialog` with mandatory audit reason input)
6. Upload Progress, Validation Errors & Success Feedback (`FileUploadDropzone`)
7. Toast Notifications (`ToastProvider`) & Session Expiry Screen (`/session-expired`)
