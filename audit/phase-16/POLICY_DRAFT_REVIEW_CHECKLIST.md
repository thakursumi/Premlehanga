# Policy Draft Review Checklist — Prem Lehanga Studio (Phase 16)

All three policy routes default to **`Draft — Owner & Legal Review Required`**. They accurately reflect implemented technical behavior without claiming legal certification.

| Route | Key Technical Facts Covered | Intentionally Left Unspecified (Requires Review) |
| --- | --- | --- |
| `/privacy-policy` | Appointment fields collected; optional unchecked marketing consent; zero ad/analytics cookies; `localStorage` wishlist & recently viewed; `sessionStorage` intro flag; `HttpOnly` admin-only session cookie; SQLite local storage; Resend/WhatsApp inactive status; phone masking & hashed lookup tokens; configurable 180-day notification retention field. | Legal entity name, dedicated privacy email, named cloud hosting vendors/regions post-migration, certified statutory retention schedules. |
| `/terms-and-conditions` | Catalogue + viewing-request purpose only (no checkout/sales/shipping); illustrative vs verified content distinction; `Pending` requests create no binding booking; acceptable use; IP ownership. | Registered company name, governing law/jurisdiction, formal dispute terms, future commercial terms of sale. |
| `/appointment-policy` | Real `PLS-YYYYMMDD-XXXXXX` reference + token; preferred-date vs live slot mode; real status machine (`Pending`, `Confirmed`, `Rescheduled`, `Cancelled`, `Completed`, `No Show`); lookup/reschedule/cancel rules; reminder scheduling rules. | Late-arrival grace period, guest count limit, deposits/fees (currently none). |

## Intentionally Excluded Operational Policies

Shipping & Delivery, Returns & Exchanges, Refund Policy, Customization Policy, and Payment Information pages are **not** published because Prem Lehanga Studio does not currently offer online checkout or purchasing.

## Approval Workflow

Once reviewed by the owner and legal counsel, update each policy's status (`Draft` → `Published`), `Last Updated Date`, and optional summary inside `/admin/content` → **Policies (Draft / Published)**.
