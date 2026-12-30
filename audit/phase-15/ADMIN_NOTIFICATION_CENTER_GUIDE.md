# Admin Notification Center Guide — Prem Lehanga Studio (Phase 15)

**Route:** `/admin/notifications` (sidebar: *Studio Operations → Notifications*)

## 1. Access Control (RBAC)

- **View queue, provider status, templates** (`notifications:read`): `owner`, `studio_manager`, `viewer`. (`catalogue_manager` receives **HTTP 403**.)
- **Retry / Cancel individual unsent jobs** (`notifications:write`): `owner`, `studio_manager`.
- **Edit reminder rules, verified studio destinations, public WhatsApp click-to-chat toggle, and trigger manual worker run** (`notifications:settings`): `owner` only.
- **Recipient privacy**: Full email/phone shown only to `owner`; `studio_manager` and `viewer` see masked recipients.

## 2. Tabs & Workflows

1. **Delivery Queue**: Search by booking ref, event type, or provider message ID; filter by status or channel; inspect failure category/message, attempt count, delivery timestamp, and retry or cancel unsent jobs individually.
2. **Provider Status**: Displays real status badges (`Operational`, `Verification Required`, `Configured`, `Incomplete`, `Disconnected`, `Error`). Clicking **Verify live status** performs authenticated probes against Resend (`/domains`) and Meta Graph API (`/{phoneId}`). Never shows `Connected` merely because an env var contains text.
3. **Templates (08)**: Displays all 8 transactional templates, email HTML+text availability, exact `WHATSAPP_TEMPLATE_*` env var names, and unset/configured state.
4. **Reminder & Channel Rules**: Owner-only controls for reminder enablement, lead hours (`1–168`), confirmed-only enforcement, max retries (`1–8`), verified studio alert email/WhatsApp, channel switches, and the optional public click-to-chat WhatsApp Business number + storefront toggle.

## 3. Operational Follow-Up on Enquiries (`/admin/enquiries`)

Extended with **Assigned Staff** (`assigned_to`) and **Follow-up Date** (`follow_up_date`). Persisted enquiries with a valid customer email queue `enquiry_acknowledgement`, and when `studio_notify_email` is configured, queue `studio_new_enquiry`. Bulk unsolicited marketing and unconsented wishlist messaging are strictly disabled.
