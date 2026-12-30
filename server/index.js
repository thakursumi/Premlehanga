import http from 'node:http'
import { createApiHandler } from './apiHandler.js'

const HOST = process.env.API_HOST || '127.0.0.1'
const PORT = Number(process.env.API_PORT || 3001)

const api = createApiHandler({ dbPath: process.env.APPOINTMENTS_DB_PATH })
const server = http.createServer((req, res) => {
  api.handle(req, res)
})

server.listen(PORT, HOST, () => {
  console.log(`Prem Lehanga Studio API listening on http://${HOST}:${PORT}`)
})

function shutdown() {
  server.close(() => {
    api.close()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
