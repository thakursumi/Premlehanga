# 07 — Role & Permission Matrix — Prem Lehanga Studio (Phase 19)

Enforced independently server-side in `server/apiHandler.js` via `hasPermission()` (`server/adminSecurity.js`), with automated tests in `tests/adminApi.test.mjs` and `tests/notifications.test.mjs`:

- **`owner`:** Full authorized access (`*`), including staff management, audit logs, availability writes, settings, and notification rules/worker trigger.
- **`studio_manager`:** Dashboard, analytics, appointments (R/W + CSV), availability (R), enquiries (R/W), customers (R), notifications (R/W — masked recipients), products/collections (R). Denied: products/collections write, settings, users, audit logs, notification settings (`403`).
- **`catalogue_manager`:** Dashboard, analytics, products (R/W + CSV), collections (R/W), media (R/W), content (R/W). Denied: appointments, customers, notifications, settings, users, audit logs (`403`).
- **`viewer`:** Read-only dashboard, analytics, appointments, availability, enquiries, notifications (masked), products, collections, media. Denied: all mutating endpoints and users/audit/settings (`403`).
- **Denied events:** Return HTTP `403` and append `auth.denied` (`outcome: "denied"`) to `audit_logs`.
