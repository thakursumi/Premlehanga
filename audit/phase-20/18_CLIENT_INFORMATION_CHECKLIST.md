# 18 — Client Information Checklist — Prem Lehanga Studio (Phase 20)

Consolidated owner/legal sign-off checklist aligned with [CLIENT_INFORMATION_CHECKLIST.md](../phase-16/CLIENT_INFORMATION_CHECKLIST.md) and [VERIFIED_BUSINESS_INFORMATION_REGISTER.md](../phase-16/VERIFIED_BUSINESS_INFORMATION_REGISTER.md).

## A. Already Verified & Active

- [x] Business display name: `Prem Lehanga Studio`
- [x] Official Instagram handle & URL: `@premlehangastudio` (`https://www.instagram.com/premlehangastudio/`)
- [x] Current authorized logo asset: `/assets/brand/prem-logo.svg` *(optional transparent-background replacement noted in `DEBT-03`)*
- [x] Safe preview disclosure copy (`Contact us for studio visit details.`) and footer tagline (`Elegance, made unforgettable.`)
- [x] Catalogue + private appointment business model (no online checkout/payment/shipping fabricated)

## B. Mandatory Launch Blockers (Owner / Legal Action Required)

- [ ] **Verified studio phone number** (with country code) for click-to-call (`tel:`).
- [ ] **Dedicated public customer enquiry email** (`mailto:`) and **internal notification inbox** (`STUDIO_NOTIFY_EMAIL`).
- [ ] **Verified physical studio address** (street, landmark, city, PIN code) + official **Google Maps URL** (`https://...`).
- [ ] **Confirmed weekly opening days, hours, holidays, consultation duration, and slot capacity** (required before enabling live slots in `/admin/availability`).
- [ ] **Official appointment & consultation policy rules** (guest limit, grace period, rescheduling/cancellation window, deposits if any).
- [ ] **Legal entity name, registered office address, governing jurisdiction, and privacy/grievance contact email.**
- [ ] **Written legal approval** of `/privacy-policy`, `/terms-and-conditions`, and `/appointment-policy` before toggling from `Draft` to `Published`.
- [ ] **Studio-verified product photography** replacing editorial concept visuals and the `7/18` quota-blocked Phase 03 slots, plus confirmation of final catalogue prices/descriptions (or `Price on Enquiry`).
- [ ] **Authorized cloud accounts:** Managed DB (Postgres/Turso), object storage (S3/R2/Supabase), Resend verified sending domain (`SPF`/`DKIM`/`DMARC`), Meta WhatsApp Business Cloud API + approved templates, and `CRON_SECRET`.
- [ ] **Written authorization to launch:** Lift `noindex, nofollow`, provision production Owner login, and deploy to `https://premlehanga.vercel.app/`.

## C. Optional Enhancements (Post-Launch or As Needed)

- [ ] Verified public **WhatsApp Business** number (`WHATSAPP_ENQUIRY_NUMBER`) if click-to-chat buttons should appear on `/contact`.
- [ ] Additional confirmed social profiles (Pinterest, YouTube, Facebook).
- [ ] Updated transparent-background logo SVG (resolves inherited `#061629` bg `PLS-033`).
- [ ] Sizing guide, alteration policy, customisation lead times, and garment care copy.
- [ ] Compressed `.mp4` lookbook masters (once `ffmpeg` is available).
