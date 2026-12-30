# 17 — Remaining Blockers & External Prerequisites — Prem Lehanga Studio (Phase 19)

These items cannot be completed inside local code without studio owner authorization, external accounts, or deployment infrastructure:

1. **Production Persistence (Serverless):** Replace local SQLite (`data/prem-appointments.sqlite`) & local `data/uploads/` with managed Postgres/Turso + object storage (S3/R2/Supabase Storage).
2. **Distributed Rate Limiting:** Replace in-memory IP buckets with Redis / Upstash / edge WAF before multi-instance production launch.
3. **Live Email & WhatsApp Providers:** Configure Resend (`RESEND_API_KEY`, verified domain DNS, `RESEND_WEBHOOK_SECRET`), Meta WhatsApp Business Cloud API (`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, approved `WHATSAPP_TEMPLATE_*` names), and `CRON_SECRET` + scheduled external cron trigger.
4. **Owner Provisioning & Business Info:** Run `npm run admin:create`; verify phone, email, address, hours, Google Maps URL, WhatsApp click-to-chat number, and approve/publish the 3 legal policy drafts.
5. **Pre-Launch Assets & SEO:** Supply official studio photography (replacing `7/18` quota-blocked images & concept visuals), compress `.mp4` masters once `ffmpeg` is installed, lift `noindex, nofollow`, and finalize CSP header for production domains.
6. **Tooling & Browser QA:** Initialize Git repository, optionally add ESLint/TypeScript (`PLS-035`), run `npx playwright install` to align Firefox/WebKit, execute physical iOS/Android/Safari/Firefox device QA, and run Lighthouse.
