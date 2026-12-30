import { createApiHandler } from '../server/apiHandler.js'

/**
 * Vercel Serverless Function adapter for `/api/*`.
 * IMPORTANT: Local SQLite files on Vercel serverless `/tmp` are ephemeral across instances.
 * Configure a managed persistent DB (Postgres / Turso / Supabase) before public production launch.
 * See `audit/phase-13/BACKEND_DEPLOYMENT_REQUIREMENTS.md`.
 */
let cached = null

export default async function handler(req, res) {
  if (!cached) {
    cached = createApiHandler({
      dbPath: process.env.APPOINTMENTS_DB_PATH || '/tmp/prem-appointments.sqlite',
    })
  }
  return cached.handle(req, res)
}
