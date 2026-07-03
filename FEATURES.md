# CampusRM — Campus Resource Management System

A full-stack web application for IUC/SEAS (Institut Universitaire de la Côte) that centralises booking, checkout, and oversight of every shared campus resource — library books, labs & rooms, equipment, the bus fleet, and academic record-keeping — behind a single role-based login.

## Tech stack

**Backend** — Node.js + Express, MongoDB via Mongoose, JWT authentication, bcrypt password hashing, `node-cron` for scheduled jobs. Modular structure: each domain lives under `src/modules/<name>/{service,controller,routes}.js`, with a consistent `{ success, data, error, message }` JSON response envelope.

**Frontend** — React 19 + TypeScript, Vite, Tailwind CSS v4, React Router v7, TanStack Query v5 for data-fetching/caching, Zustand for client state, React Hook Form + Zod for form validation, Recharts for dashboard visualisations.

## Roles

| Role | Purpose |
|---|---|rooms, requests equipment, borrows library books, reserves bus seats. |
| `FACULTY` | Teaches subjects: class logs, attendance, internal & assignment marks. Shares the Faculty dashboard with `STAFF`. |
| `STAFF` | General staff account; sees the Faculty dashboard and booking
| `STUDENT` | Books labs//library features. |
| `LIBRARIAN` | Manages the book catalogue, checkouts/returns, circulation reports. |
| `LAB_MANAGER` | Approves/rejects lab & room bookings, views utilisation reports. |
| `EQUIPMENT_MANAGER` | Approves equipment checkouts, logs maintenance, views usage reports. |
| `BUS_MANAGER` | Manages the fleet, routes, trip schedules, and occupancy reports. |
| `ADMIN` | Full oversight: user approval/blocking, institutional registry, audit log, cross-module dashboard. |

Every route is protected by `authenticate` (JWT) and `authorize(...)` (role allow-list) middleware; the frontend mirrors this with a `RoleRoute` guard so a user never even sees a nav item or page they can't act on.

## Account lifecycle & security

- **Registration is gated by an Institutional Registry**: new accounts must match a pre-loaded School ID record (name, email, role, department), so nobody can self-assign a role like `ADMIN` or `LIBRARIAN`.
- New accounts start as `PENDING` and require admin **approval** before they can log in; an admin can also **reject** a pending signup outright.
- Approved accounts can be **blocked** (revokes login without deleting data) or **deleted** (only if they have no open bookings/checkouts/loans) — with safeguards so the last active admin can never be blocked, deleted, or block/delete themselves.
- Users who repeatedly fail to return overdue library items are **auto-suspended** (blocked) by a scheduled job.
- **Change Password** requires the user's real current password, verified server-side with `bcrypt.compare()` — the server never stores or returns a plaintext password to any client.
- Passwords are hashed with bcrypt and stripped from every JSON response (`toJSON()` override on the User model).
- Every sensitive action (approvals, blocks, deletions, logins to a blocked account, etc.) is written to an immutable **Audit Log**, queryable by admins, with a "flagged actions" view highlighting the most security-relevant events.

## Authentication UX

Sign-in and registration happen via a tabbed **modal** on the public landing page (`/`) rather than separate pages — logging out, an expired session, or hitting a protected route while signed out all return to `/` with the Sign In tab pre-opened. There is no standalone `/login` page.

## Module-by-module functionality

### Library
- Catalogue search and book detail view (all authenticated users).
- Borrow / return workflow with due dates and overdue tracking.
- "My Books" view of a user's active and past loans.
- Librarian/Admin: add, edit, delete catalogue entries; process returns; circulation reports.

### Labs & Rooms
- Browse labs/rooms and their live schedule.
- Book a lab/room with automatic **conflict detection** against existing confirmed/pending bookings.
- "My Bookings" + self-service cancellation.
- Lab Manager/Admin: approve or reject pending booking requests; utilisation reports.

### Equipment
- Browse the equipment inventory and real-time availability.
- Request a checkout; "My Requests" tracks status.
- Equipment Manager/Admin: approve/reject requests, check items out and back in, track overdue checkouts, log and complete maintenance, usage reports.
- Students/faculty with a poor return history can be flagged `equipmentRestricted`.

### Bus Fleet
- View routes, scheduled trips, and seat availability.
- Reserve or cancel a seat on a trip; view personal booking history.
- Bus Manager/Admin: manage the fleet and routes, schedule trips, mark trips delayed/cancelled/completed, log completed trips, schedule/complete vehicle maintenance, occupancy reports.

### Academic Logbook
- Admin sets up Subjects and assigns a Faculty owner; Faculty/Admin enroll students.
- Faculty record per-session **class logs** (topic, period) with a duplicate-session guard.
- Faculty record **attendance** per session; the system computes a running attendance percentage per student (with late sessions weighted) and automatically notifies students who drop below the configured minimum.
- Faculty record **internal assessment marks** (quiz/midterm/CA) and **assignment marks**, each student notified the moment marks are published; assignment marks also show the class average.
- **Course progress** view: topics covered vs. planned sessions, attendance trend, and (for students) personal standing vs. class average.
- Faculty/Admin attendance reports across one or every subject.

### Notifications
- A real, persisted in-app notification feed (bell icon) — no email integration.
- Fired automatically for: equipment due-soon/overdue/restricted, lab/equipment booking approvals, bus trip confirmations/cancellations/maintenance alerts, published grades, low-attendance warnings, and library overdue/suspension events.
- Mark one or all notifications as read.

### Admin Dashboard
- Aggregate stats and charts: bookings by status, resource availability by type, a 14-day booking activity trend, and users-by-role breakdown — all backed by live MongoDB aggregation queries, not mock data.
- **Manage Users**: filter by status/role, approve/reject pending signups, block/unblock/delete approved accounts.
- **Institutional Registry** management (who's pre-authorised to register, and as what role).
- **Audit Log** viewer with a flagged-actions widget for at-a-glance security review.
- Cross-module **Reports** page.

### Role dashboards
Every role lands on a dashboard tailored to them on login (`ROLE_HOME` mapping): Student, Faculty/Staff, Librarian, Lab Manager, Equipment Manager, Bus Manager, and Admin each get their own at-a-glance summary cards, quick actions, and recent activity — e.g. the Student dashboard shows active bookings, borrowed books, overdue items and unread notifications; the Faculty dashboard shows today's classes, pending grading, upcoming bookings, and notifications.

## Cross-cutting design notes

- **Conflict detection** (`src/modules/shared/conflictDetection.js`) is shared logic reused by labs, equipment, and bus trip scheduling to prevent double-booking the same resource in an overlapping time window.
- **RBAC** is enforced identically in two layers: Express middleware on every backend route, and React Router guards on every frontend route — so an unauthorized request is rejected long before any UI is rendered.
- **Audit logging** and **notifications** are both fire-and-forget utilities that never throw, so a logging/notification failure can never block the underlying business action.
