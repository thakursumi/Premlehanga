# Phase 13 — Real Appointment Booking Implementation

**Project:** Prem Lehanga Studio (`https://premlehanga.vercel.app/`)  
**Phase:** 13 of 20 — Real Appointment Booking System, Backend APIs and Database Integration  
**Local Preview URL:** `http://127.0.0.1:4198/` (proxies `/api/*` → `http://127.0.0.1:3001`)  
**API Server URL:** `http://127.0.0.1:3001` (`data/prem-appointments.sqlite`)  
**Status:** `PASS WITH DOCUMENTED LIMITATIONS` *(not yet production-ready until cloud DB, studio hours, admin token, and notification provider credentials are configured)*

## 1. Summary of What Was Built
Transformed the previous browser-only enquiry note generator into a **real, validated, SQLite-backed appointment request system** with:
- Persistent relational database (`better-sqlite3`, WAL mode, foreign keys, versioned schema migrations, indexes).
- Framework-agnostic Node HTTP API server (`server/index.js`, `server/apiHandler.js`) + Vite `/api` proxy + Vercel serverless adapter (`api/[...route].js`, `vercel.json`).
- Public endpoints for availability checking, idempotent atomic appointment creation, secure customer lookup, rescheduling, and cancellation.
- Fail-closed authorized `/api/admin/*` endpoints prepared for the Phase 14 admin dashboard.
- Upgraded `EnquiryForm.jsx` submitting real `POST /api/appointments` requests with optional email, optional unchecked marketing consent, conditional time-slot picker, `Idempotency-Key`, field-specific server validation, failure recovery preserving user inputs, and genuine persisted **Booking Acknowledgement** (`status: Pending`, unique `PLS-YYYYMMDD-XXXXXX` reference, private lookup token, masked phone).
- New `BookingLookup.jsx` mounted on `/contact` allowing customers to check status, reschedule date, or cancel using booking reference + (phone number or lookup token).
- Updated `HomePage.jsx` (`#appointment`) and `ContactPage.jsx` copy so the UI accurately reflects `Pending` database-backed requests without claiming confirmed bookings.

## 2. Files Created / Modified
- **Created:**
  - `server/db.js`, `server/catalogue.js`, `server/security.js`, `server/validation.js`, `server/bookingService.js`, `server/apiHandler.js`, `server/index.js`
  - `api/[...route].js`
  - `.env.example`
  - `src/utils/appointmentApi.js`
  - `src/components/BookingLookup.jsx`
  - `src/styles/booking.css`
  - `tests/bookingApi.test.mjs`
  - `audit/phase-13/*.md` (10 reports)
- **Modified:**
  - `package.json` (`better-sqlite3` dependency, `"api"` script, updated `"test:unit"`)
  - `.gitignore` (`data/`, `*.sqlite*`)
  - `vite.config.js` (`/api` dev/preview proxy)
  - `vercel.json` (`/api/(.*)` rewrite before SPA fallback)
  - `playwright.config.js` (boots API + Vite dev server)
  - `src/components/EnquiryForm.jsx`
  - `src/pages/ContactPage.jsx`
  - `src/pages/HomePage.jsx`
  - `src/styles.css` (`@import "./styles/booking.css";`)
  - `e2e/site.spec.js`
