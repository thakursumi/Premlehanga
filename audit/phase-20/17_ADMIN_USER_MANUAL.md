# 17 — Admin User Manual — Prem Lehanga Studio (Phase 20)

A plain-language guide for the **Prem Lehanga Studio** team. *No passwords, API keys, or secret tokens appear in this document.*

## 1. Signing In & Staff Roles

- Open **`/admin/login`** and sign in with the email and password provisioned by your studio Owner (first Owner account is created securely via `npm run admin:create`).
- Sessions are protected and expire automatically; always click **Sign Out** when leaving a shared device.
- **4 Roles (enforced by the server):**
  - **Owner:** Full access — staff accounts, provider/notification settings, audit logs, studio settings, content, media, products, appointments, enquiries.
  - **Studio Manager:** Appointments, calendar, availability, enquiries, customers, catalogue & content updates (cannot manage Owner/staff roles or provider secrets).
  - **Catalogue Manager:** Products, collections, media library, and editorial content/FAQs.
  - **Viewer:** Read-only access to dashboards and records.

## 2. Managing Appointments & Calendar

- Open **Appointments** (`/admin/appointments`) to filter by status (`Pending`, `Confirmed`, `Rescheduled`, `Completed`, `Cancelled`), search by customer or booking reference, inspect linked products, add internal notes, or update status.
- Open **Calendar** (`/admin/calendar`) for the day/month schedule view.
- Customer bookings always arrive as **`Pending`** — they are never auto-confirmed until studio staff review and confirm them.
- **Formula-safe CSV Export:** Click Export to download appointment/enquiry sheets cleanly for offline studio review (spreadsheet formulas are neutralized automatically).

## 3. Setting Studio Hours & Availability

- Open **Availability** (`/admin/availability`) to configure weekly opening days, slot duration, simultaneous capacity, advance booking window, and holiday/closed dates.
- Until confirmed studio hours are enabled, customers submit flexible visit **requests** (not locked live time slots).

## 4. Handling Enquiries & Customers

- Open **Enquiries** (`/admin/enquiries`) to view studio enquiries, assign a staff member (`assignedTo`), set a follow-up date (`YYYY-MM-DD`), track status, and record private consultation notes.
- Open **Customers** (`/admin/customers`) to view returning guests, booking history, and saved enquiry records.

## 5. Updating Products, Collections & Media

- **Products** (`/admin/products`): Add/edit ensembles, descriptions, fabrics, pricing notes (`Price on Enquiry` stays clean when no price is set), featured flag, and `Draft` / `Published` status. Published changes appear immediately on the public website.
- **Collections** (`/admin/collections`): Manage collection titles, editorial summaries, display order, and cover images. Only `Published` collections show publicly.
- **Media Library** (`/admin/media`): Upload authorized studio images (file signatures are verified server-side). Images currently attached to a product or collection cannot be deleted accidentally (server returns a protection warning `409`).

## 6. Editing Announcements, FAQs & Policies

- Open **Content** (`/admin/content`) to update the top announcement bar, preview disclosures, homepage copy, **12 FAQs**, and the **3 policy pages** (`Privacy Policy`, `Terms & Conditions`, `Appointment Policy`).
- Keep legal policies marked **`Draft`** until qualified legal counsel approves them; toggle to **`Published`** only after written sign-off.
- Open **Settings** (`/admin/settings`) to enter confirmed studio details (phone, email, physical address, weekly hours, Google Maps URL, footer tagline). Leave unverified fields blank so nothing fictional displays publicly.

## 7. Notifications & WhatsApp / Email Logs

- Open **Notifications** (`/admin/notifications`) — **Owner only** — to view the outbound queue (`Pending`, `Processing`, `Sent`, `Delivered`, `Skipped`, `Failed`), preview all 8 Burgundy × Champagne email/WhatsApp templates, inspect delivery logs, retry failed messages, or run live connectivity checks once credentials are configured.
- Messages for unconfigured providers or unapproved WhatsApp templates are safely marked **`Skipped`** — never sent improperly.

## 8. Staff Accounts, Audit Logs & Support

- **Admin Users** (`/admin/users`, Owner only): Invite/manage staff accounts and roles. The system prevents removing or demoting the last remaining Owner.
- **Audit Logs** (`/admin/audit-logs`, Owner only): Read-only record of sensitive actions (logins, status changes, edits, exports).
- **Technical Support:** For login lockouts, failed email/WhatsApp delivery, or deployment updates, contact your authorized site administrator with the approximate timestamp and screen name — never share passwords over chat or email.
