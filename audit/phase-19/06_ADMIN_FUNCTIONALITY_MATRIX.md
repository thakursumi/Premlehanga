# 06 — Admin Functionality Matrix — Prem Lehanga Studio (Phase 19)

| Module | Route | Real DB Backing | Verified Operations |
| --- | --- | :---: | --- |
| Login | `/admin/login` | Yes (`admin_users`/`admin_sessions`) | Auth, 401/503 errors, redirect |
| Dashboard | `/admin/dashboard` | Yes | SQL KPIs, charts, trends, upcoming, empty states |
| Appointments | `/admin/appointments` | Yes | Search, status filter, transitions, internal note, history, CSV |
| Calendar | `/admin/appointments/calendar` | Yes | Month/Week/Day, Today, blocked markers, TZ |
| Enquiries | `/admin/enquiries` | Yes | Create/list/filter, `assignedTo`, validated `followUpDate` (`P19-07`), status |
| Customers | `/admin/customers` | Yes | Normalized-phone grouping, masked list, history drawer |
| Products | `/admin/products` | Yes | CRUD, draft/publish/archive, live storefront sync, CSV, safe URL (`P19-03`) |
| Collections | `/admin/collections` | Yes | CRUD, reorder, publish, category rename sync, safe URL (`P19-03`) |
| Media | `/admin/media` | Yes | Magic-byte upload (`<= 5 MiB`), serve, ref delete protection (`409`) |
| Content | `/admin/content` | Yes | Announcement bar, FAQs, policy draft/published states |
| Availability | `/admin/availability` | Yes | Live-slot toggle, hours, days, capacity, holidays |
| Analytics | `/admin/analytics` | Yes | Honest SQL rates & breakdowns; marks traffic unconfigured |
| Notifications | `/admin/notifications` | Yes | Outbox queue, retry/cancel, live provider probe, templates, rules |
| Settings | `/admin/settings` | Yes | Display info, hours, maps URL, validated `verifiedEmail` (`P19-05`) |
| Staff & Roles | `/admin/users` | Yes | Provision, role update, deactivate (purges sessions), last-owner guard |
| Audit Logs | `/admin/audit-logs` | Yes | Append-only filterable log, no secrets |
