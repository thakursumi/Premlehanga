# Phase 13 — Appointment System Architecture

```mermaid
flowchart LR
  UI["React SPA (EnquiryForm / BookingLookup)"] -->|"POST/GET /api/*"| Proxy["Vite Proxy / Vercel Rewrite"]
  Proxy --> API["server/apiHandler.js (rate limit, CORS, 64KB limit)"]
  API --> Auth{"/api/admin/*?"}
  Auth -->|"Bearer token >= 24 chars"| Service["server/bookingService.js"]
  Auth -->|"Public route"| Service
  Service --> Val["server/validation.js + server/catalogue.js"]
  Service --> DB[("SQLite (WAL, BEGIN IMMEDIATE)")]
  Service --> Notif["notification_events (pending_provider)"]
```

## Key Architectural Decisions
- **Existing stack preserved:** React 19 + Vite 6 frontend unchanged; backend built with native `node:http` + `better-sqlite3` (zero heavy Express/ORM bloat).
- **No fabricated network responses:** Every submission hits `/api/appointments`; errors display inline while preserving user input.
- **Server-side catalogue allow-list (`server/catalogue.js`):** Validates `collectionSlug` and `productSlugs` strictly on the backend — never trusts client-supplied titles, descriptions, or prices.
- **Atomic concurrency protection:** `db.transaction(...).immediate()` (`BEGIN IMMEDIATE`) serializes idempotency checks and slot-capacity queries so simultaneous customers cannot overbook a slot.
- **Decoupled notification foundation:** Persists `whatsapp` and `email` rows with status `'pending_provider'` inside `notification_events` for Phase 15 integration without blocking booking persistence or falsely marking messages delivered.
