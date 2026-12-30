# Message Template Inventory — Prem Lehanga Studio (Phase 15)

All 8 templates are implemented in `server/notificationTemplates.js`. HTML emails follow the **Royal Burgundy (`#3B0C1D`) × Royal Wine (`#641C35`) × Premium Ivory (`#FAF5ED`) × Champagne Gold (`#C8A575`) × Dark Espresso (`#211719`)** system with inline CSS, HTML-escaped user fields, plain-text alternatives, and zero fabricated addresses, offers, or prices.

| # | Template ID | Audience | Email Subject Pattern | WhatsApp Env Var (Meta Approval Required) | Status Accuracy |
| --- | --- | --- | --- | --- | --- |
| A | `appointment_request_received` | Customer | `Viewing request received — <REF>` | `WHATSAPP_TEMPLATE_REQUEST_RECEIVED` | Explicitly states **Pending confirmation** — never claims booked/confirmed. |
| B | `appointment_confirmed` | Customer | `Appointment confirmed — <REF>` | `WHATSAPP_TEMPLATE_CONFIRMED` | Includes confirmed date/time (`timezone`). |
| C | `appointment_rescheduled` | Customer | `Appointment rescheduled — <REF>` | `WHATSAPP_TEMPLATE_RESCHEDULED` | Notes prior reminders cancelled + updated schedule. |
| D | `appointment_cancelled` | Customer | `Appointment cancelled — <REF>` | `WHATSAPP_TEMPLATE_CANCELLED` | Includes reason if provided; confirms reminders stopped. |
| E | `appointment_reminder` | Customer | `Reminder: upcoming viewing (<REF>)` | `WHATSAPP_TEMPLATE_REMINDER` | Sent only for eligible appointments (`Confirmed` by default). |
| F | `studio_new_appointment` | Studio | `[Studio] New Pending viewing request <REF>` | `WHATSAPP_TEMPLATE_STUDIO_APPOINTMENT` | Masks customer phone; directs staff to `/admin/appointments`. |
| G | `studio_new_enquiry` | Studio | `[Studio] New enquiry logged — <Name>` | `WHATSAPP_TEMPLATE_STUDIO_ENQUIRY` | Directs staff to `/admin/enquiries` (no PII leak in subject). |
| H | `enquiry_acknowledgement` | Customer | `Enquiry received — <Studio>` | `WHATSAPP_TEMPLATE_ENQUIRY_ACK` | Triggered only when persisted enquiry has valid email contact. |

## WhatsApp Body Parameter Mapping

1. Appointment templates (A–F): `[customerName, bookingReference, dateText, status]`
2. `studio_new_enquiry`: `[customerName, enquiryType, status]`
3. `enquiry_acknowledgement`: `[customerName, enquiryId]`

All parameter strings are truncated safely (`<= 120` chars) and default to `-` if empty. Unset `WHATSAPP_TEMPLATE_*` variables cause jobs to be marked **Skipped** (`unapproved_template`) — no unapproved template name is ever invented or transmitted.
