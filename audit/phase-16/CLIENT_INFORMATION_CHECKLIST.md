# Client Information Checklist — Prem Lehanga Studio (Phase 16)

Items requiring explicit written confirmation from the **Prem Lehanga Studio owner** (and legal counsel where noted) before public production launch:

## 1. Studio Identity & Contact Channels
- [ ] Confirm official studio phone number (with country code) for click-to-call (`tel:`).
- [ ] Confirm dedicated public customer enquiry email (`mailto:`).
- [ ] Confirm whether a verified **WhatsApp Business** number should be enabled for public click-to-chat (`https://wa.me/...`).
- [ ] Confirm physical studio address (exact street, landmark, city, PIN code) and official Google Maps URL (`https://...`).
- [ ] Confirm weekly opening days, hours, holiday closures, consultation duration, and simultaneous slot capacity (needed before enabling live slots in `/admin/availability`).
- [ ] Confirm any additional official social links (e.g., Pinterest, YouTube, Facebook).
- [ ] Provide updated transparent-background logo SVG if desired (addresses inherited `PLS-033`).

## 2. Commercial, Service & Policy Decisions
- [ ] Confirm official consultation/appointment policy (guest limit, late-arrival grace period, deposits, cancellation/rescheduling window).
- [ ] Confirm sizing guidance, alteration availability, customisation lead times, and garment care instructions.
- [ ] Confirm whether online selling, shipping, returns, or exchanges will ever be offered (currently disabled — catalogue + appointment model only).
- [ ] Confirm legal entity name, registered office address, governing law/jurisdiction, and designated privacy/grievance contact email.
- [ ] Have qualified legal counsel review and approve `/privacy-policy`, `/terms-and-conditions`, and `/appointment-policy` before toggling their status from `Draft` to `Published` in `/admin/content`.

## 3. Technical / Infrastructure Sign-Off (from Phases 13–15)
- [ ] Authorize managed database (Postgres/Turso) + object storage (S3/R2) for serverless production.
- [ ] Authorize Resend sending domain DNS (`SPF`/`DKIM`/`DMARC`) + API key + webhook secret.
- [ ] Authorize Meta WhatsApp Business Cloud API account + approved message templates.
- [ ] Supply `CRON_SECRET` and Owner login provisioning (`npm run admin:create`).
- [ ] Confirm when to lift `noindex, nofollow` and publish verified studio photography replacing editorial concepts.
