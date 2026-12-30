# WhatsApp Business Platform Integration Setup — Prem Lehanga Studio (Phase 15)

**Current Status:** **Disconnected / Not Yet Operational** (code, webhook verification, template mapping, and admin status probes are implemented; real Meta Business account credentials and approved templates are not yet supplied).

## 1. Architecture Selected

- Official **Meta WhatsApp Business Cloud API** (`POST https://graph.facebook.com/{WHATSAPP_GRAPH_API_VERSION}/{WHATSAPP_PHONE_NUMBER_ID}/messages`).
- Strictly uses `type: "template"` messages for business-initiated notifications. Never uses unofficial WhatsApp Web scraping or personal account automation.
- Optional public **click-to-chat** link (`https://wa.me/<digits>`) rendered via `src/components/WhatsAppEnquiryButton.jsx` **only** when the studio explicitly enters and enables a verified business number inside `/admin/notifications` (`whatsappEnquiryEnabled = true`). Currently **hidden** (`enabled: false`).

## 2. Owner-Only Prerequisites Before Going Live

1. Create/verify a **Meta Business Account** and **WhatsApp Business Account (WABA)** in Meta Business Manager.
2. Register and verify an authorized **WhatsApp Business Phone Number**; record its `Phone Number ID` and `Business Account ID`.
3. Create a **System User** with `whatsapp_business_messaging` permission and generate a permanent access token (`WHATSAPP_ACCESS_TOKEN`).
4. Locate your **Meta App Secret** (`WHATSAPP_APP_SECRET`) under App Settings → Basic.
5. Submit and obtain Meta approval for the message templates listed in [MESSAGE_TEMPLATE_INVENTORY.md](./MESSAGE_TEMPLATE_INVENTORY.md). Unset template env vars are safely marked **Skipped** so unapproved templates are never sent.
6. Configure the Meta webhook callback URL: `https://<your-production-domain>/api/webhooks/whatsapp`
   - Subscribe to `messages` status updates (`sent`, `delivered`, `read`, `failed`).
   - Set the identical verify token in `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
7. Complete Meta Business Verification and review current WhatsApp conversation pricing in your Meta dashboard (no zero-cost guarantee is assumed).

## 3. Required Environment Variables

See sanitized [.env.example](../../.env.example):
- `WHATSAPP_GRAPH_API_VERSION` (default `v21.0`)
- `WHATSAPP_BUSINESS_ACCOUNT_ID`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_APP_SECRET`
- `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
- `WHATSAPP_TEMPLATE_LANGUAGE` (default `en`)
- `WHATSAPP_TEMPLATE_REQUEST_RECEIVED`, `WHATSAPP_TEMPLATE_CONFIRMED`, `WHATSAPP_TEMPLATE_RESCHEDULED`, `WHATSAPP_TEMPLATE_CANCELLED`, `WHATSAPP_TEMPLATE_REMINDER`, `WHATSAPP_TEMPLATE_STUDIO_APPOINTMENT`, `WHATSAPP_TEMPLATE_STUDIO_ENQUIRY`, `WHATSAPP_TEMPLATE_ENQUIRY_ACK`
- `WHATSAPP_ENQUIRY_NUMBER` (optional verified public click-to-chat E.164 digits)

## 4. Verification Procedure

1. Populate env vars on the API host (never in frontend bundles or Git).
2. Open `/admin/notifications` → **Provider Status** tab → click **Verify live status**.
   - Performs an authenticated `GET https://graph.facebook.com/{version}/{phoneId}?fields=verified_name,display_phone_number`.
   - Displays `Operational` only when Meta responds `200` with a verified business line.
3. Submit a test booking using an explicitly authorized test recipient phone number before enabling live traffic.
