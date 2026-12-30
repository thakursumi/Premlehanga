# Role & Permission Matrix — Prem Lehanga Studio (Phase 14)

All authorization checks are enforced independently on the backend inside `server/apiHandler.js` via `hasPermission(user.role, perm)` (`server/adminSecurity.js`). Frontend navigation filtering in `src/admin/AdminContext.jsx` is solely a UX convenience.

Denied attempts return **HTTP 403** and are recorded in `audit_logs` with `action: "auth.denied"` and `outcome: "denied"`.

| Permission | Owner (`owner`) | Studio Manager (`studio_manager`) | Catalogue Manager (`catalogue_manager`) | Viewer (`viewer`) |
| --- | :---: | :---: | :---: | :---: |
| `dashboard:read` | Allow | Allow | Allow | Allow |
| `analytics:read` | Allow | Allow | Allow | Allow |
| `appointments:read` | Allow | Allow | Deny | Allow |
| `appointments:write` (status, internal note) | Allow | Allow | Deny | Deny |
| `availability:read` | Allow | Allow | Deny | Allow |
| `availability:write` | Allow | Deny | Deny | Deny |
| `enquiries:read` | Allow | Allow | Deny | Allow |
| `enquiries:write` | Allow | Allow | Deny | Deny |
| `customers:read` | Allow | Allow | Deny | Deny |
| `products:read` | Allow | Allow | Allow | Allow |
| `products:write` (create, edit, publish, archive) | Allow | Deny | Allow | Deny |
| `collections:read` | Allow | Allow | Allow | Allow |
| `collections:write` | Allow | Deny | Allow | Deny |
| `media:read` | Allow | Deny | Allow | Allow |
| `media:write` (upload, delete) | Allow | Deny | Allow | Deny |
| `content:read` | Allow | Deny | Allow | Deny |
| `content:write` | Allow | Deny | Allow | Deny |
| `settings:read` | Allow | Deny | Deny | Deny |
| `settings:write` | Allow | Deny | Deny | Deny |
| `users:read` | Allow | Deny | Deny | Deny |
| `users:write` (provision, role change, deactivate) | Allow | Deny | Deny | Deny |
| `audit:read` | Allow | Deny | Deny | Deny |
| `exports:appointments` (CSV) | Allow | Allow | Deny | Deny |
| `exports:catalogue` (CSV) | Allow | Deny | Allow | Deny |

## Safety Guards

- **Least privilege by default**: Unrecognized roles or permissions evaluate to `false`.
- **Last active Owner protection**: `updateUser()` returns **HTTP 409** if a request attempts to demote or deactivate the sole active `owner`.
- **Immediate session revocation**: Deactivating a staff user deletes all of their active rows in `admin_sessions`.
- **Bearer token fallback**: When `APPOINTMENT_ADMIN_TOKEN` is configured (`>= 24` chars) and supplied via `Authorization: Bearer <token>`, it maps to the `owner` role for headless API automation.
