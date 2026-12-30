import crypto from 'node:crypto'
import { openDatabase } from './db.js'
import { hashPassword, ROLES } from './adminSecurity.js'

/**
 * Secure CLI provisioning script for initial or additional admin accounts.
 * Usage:
 *   node server/createAdmin.js --email owner@studio.example --name "Studio Owner" --role owner --password "<strong-password>"
 *   (or set ADMIN_INIT_PASSWORD env var to avoid shell history)
 */
function parseArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    if (key.startsWith('--') && i + 1 < argv.length) {
      args[key.slice(2)] = argv[i + 1]
      i += 1
    }
  }
  return args
}

const args = parseArgs(process.argv.slice(2))
const email = String(args.email || process.env.ADMIN_INIT_EMAIL || '').trim().toLowerCase()
const name = String(args.name || process.env.ADMIN_INIT_NAME || '').trim()
const role = String(args.role || 'owner').trim()
const password = args.password || process.env.ADMIN_INIT_PASSWORD || ''

if (!email || !email.includes('@')) {
  console.error('Error: provide a valid --email address.')
  process.exit(1)
}
if (!name) {
  console.error('Error: provide --name.')
  process.exit(1)
}
if (!ROLES.includes(role)) {
  console.error(`Error: --role must be one of: ${ROLES.join(', ')}`)
  process.exit(1)
}
if (String(password).length < 10) {
  console.error('Error: password must be at least 10 characters (use --password or ADMIN_INIT_PASSWORD).')
  process.exit(1)
}

const db = openDatabase()
const existing = db.prepare('SELECT id FROM admin_users WHERE email = ?').get(email)
if (existing) {
  console.error(`Error: admin user ${email} already exists.`)
  db.close()
  process.exit(1)
}

const id = crypto.randomUUID()
const now = new Date().toISOString()
db.prepare(`
  INSERT INTO admin_users (id, email, name, role, password_hash, is_active, created_at)
  VALUES (?, ?, ?, ?, ?, 1, ?)
`).run(id, email, name, role, hashPassword(password), now)

db.prepare(`
  INSERT INTO audit_logs (actor_id, actor_email, actor_role, action, resource_type, resource_id, summary, outcome, created_at)
  VALUES ('cli', 'cli', 'owner', 'admin.provision', 'admin_user', ?, ?, 'success', ?)
`).run(id, `Provisioned ${role} account for ${email}`, now)

console.log(`Created ${role} admin account: ${email} (id=${id})`)
db.close()
