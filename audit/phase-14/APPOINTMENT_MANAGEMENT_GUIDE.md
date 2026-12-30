# Appointment Management Guide — Prem Lehanga Studio (Phase 14)

## 1. Status Lifecycle & Valid Transitions

Customer requests submitted on `/contact` or the homepage always start as **`Pending`** — they are never auto-confirmed. Valid transitions enforced by `server/validation.js` (`ALLOWED_TRANSITIONS`):

- `Pending` → `Confirmed`, `Rescheduled`, `Cancelled`
- `Confirmed` → `Rescheduled`, `Cancelled`, `Completed`, `No Show`
- `Rescheduled` → `Confirmed`, `Rescheduled`, `Cancelled`, `Completed`, `No Show`
- `Cancelled`, `Completed`, `No Show` → terminal states (no further transitions)

Invalid transitions return **HTTP 409**.

## 2. Reviewing & Updating Appointments (`/admin/appointments`)

- Search by booking reference, customer name, or occasion; filter by status (counts per status displayed live in dropdown).
- Click **Open** to inspect the detail drawer:
  - Full contact details, occasion, collection, shortlisted designs, customer note, and marketing consent flag.
  - **Transition Status** controls with optional reason persisted to `appointment_status_history`.
  - **Internal Studio Note** (`appointments.internal_note`) — private staff notes that are never returned by public endpoints (`/api/appointments/lookup`).
  - **Status Timeline** — immutable ordered audit trail of every status change.
  - **Notification Queue Status** — displays honestly logged `notification_events` (`pending_provider` until an external WhatsApp/Email provider is integrated).

## 3. Calendar View (`/admin/appointments/calendar`)

- Supports **Month**, **Week**, and **Day** views with a **Today** shortcut.
- Displays studio timezone (`Asia/Kolkata` by default), capacity mode (preferred-date vs live slot capacity), and blocked/holiday date markers.
- Clicking any date updates the day schedule table below.

## 4. Availability Configuration (`/admin/availability`)

- Editable by `owner` only (`availability:write`); readable by `studio_manager` and `viewer`.
- **`isLiveSlotsConfigured`**: Keep unchecked (`false`) until actual studio working hours, duration, and slot capacity are confirmed. When enabled, `/contact` fetches real capacity-checked slots and atomically rejects overbooking under concurrency.
- Configure working days, open/close times (`HH:MM`), duration, interval, buffer, advance window, capacity, `pendingReservesCapacity`, blocked dates, and holiday overrides.

## 5. Formula-Safe Exports & Enquiries

- **Appointments CSV** (`/api/admin/exports/appointments.csv`): Available to `owner` and `studio_manager`, protected against formula injection (`sanitizeCsvCell`).
- **Enquiries (`/admin/enquiries`)**: Log walk-in, phone, WhatsApp, or Instagram DM leads and track statuses (`New`, `Contacted`, `Follow-up Required`, `Appointment Requested`, `Converted`, `Closed`).
- **Customers (`/admin/customers`)**: Derived deterministically by normalized phone number (never merged solely by name) with masked phone numbers in list view.
