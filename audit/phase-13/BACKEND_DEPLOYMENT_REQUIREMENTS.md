# Phase 13 — Backend Deployment Requirements

## Local Development (Verified Working)
1. Node.js 20.19+ (`better-sqlite3` compiles native binary cleanly on macOS arm64 with clang).
2. Copy `.env.example` → `.env` (optional for public booking; required to set `APPOINTMENT_ADMIN_TOKEN` for `/api/admin/*`).
3. Start API: `npm run api` (`http://127.0.0.1:3001`, persists to `data/prem-appointments.sqlite`).
4. Start frontend: `npm run dev` or `npm run build && npm run preview` (both proxy `/api` → `http://127.0.0.1:3001`).

## Required Environment Variables (see `.env.example`)
- `APPOINTMENTS_DB_PATH` — path to SQLite DB file (default `data/prem-appointments.sqlite`).
- `API_HOST` / `API_PORT` — standalone server bind (`127.0.0.1` / `3001`).
- `APPOINTMENT_ADMIN_TOKEN` — strong random token (`>=24` chars) to unlock `/api/admin/*`.
- `ALLOWED_ORIGIN` — optional comma-separated CORS allow-list.
- `STUDIO_TIMEZONE` — default `Asia/Kolkata` (confirm real business timezone).

## Critical Vercel Serverless Production Prerequisite
`api/[...route].js` adapts the handler for Vercel Functions and `vercel.json` routes `/api/*` correctly, **but local SQLite files in `/tmp` on Vercel serverless are ephemeral and NOT durable across cold starts or instances.**

Before public production launch:
1. Provision a **managed persistent database** (e.g., Postgres on Supabase/Neon, or Turso/libSQL) and swap the storage adapter in `server/db.js`.
2. Configure **verified studio working hours, slot capacity, and holidays** via `PATCH /api/admin/availability`.
3. Provision **admin authentication** (Phase 14) and **WhatsApp / Email notification providers** (Phase 15).
4. Add **distributed rate limiting** (Upstash Redis / Vercel KV).
5. **No production credentials were invented and no cloud deployment was executed in Phase 13.**
