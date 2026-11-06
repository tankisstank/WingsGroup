import 'dotenv/config'
import assert from 'node:assert/strict'
import { getPayload, createLocalReq } from 'payload'

const database = new URL(process.env.DATABASE_URL!)
assert.equal(database.protocol, 'postgresql:')
assert.equal(database.hostname, '127.0.0.1')
assert.equal(database.port, '5592')
assert.equal(database.username, 'e2e')
assert.equal(database.password, 'e2e')
assert.equal(database.pathname, '/wings_us092_us087_test')
assert(!database.search && !database.hash)
assert.equal(process.env.PAYLOAD_DB_PUSH, 'false')
assert.notEqual(process.env.PAYLOAD_DROP_DATABASE, 'true')
assert.equal(process.env.PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR, 'true')
assert(!process.env.E09_PREVIEW_STORE_URL && !process.env.E09_PREVIEW_STORE_TOKEN)
const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
const req = await createLocalReq({ context: { seed: true, disableRevalidate: true } }, payload)
const email = 'us092-editor@example.invalid'
const existing = await payload.find({ collection: 'users', where: { email: { equals: email } }, req })
const sites = await payload.find({ collection: 'sites', where: { code: { equals: 'wings-go' } }, limit: 1, req })
assert(sites.docs[0], 'WingsGo fixture site is required')
const data = { email, password: 'local-us092-acceptance-only', name: 'US092 acceptance editor', role: 'editor' as const, sites: [sites.docs[0].id] }
const user = existing.docs[0]
  ? await payload.update({ collection: 'users', id: existing.docs[0].id, data, req })
  : await payload.create({ collection: 'users', data, req })
assert.equal(user.role, 'editor')
console.log('US092 scoped editor ready', user.id)
await payload.destroy()
process.exit(0)
