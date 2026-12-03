import assert from 'node:assert/strict'
import { config as loadEnv } from 'dotenv'

export function validateUs075Environment(environment: Record<string, string | undefined>) {
  const url = new URL(environment.DATABASE_URL || 'about:blank')
  assert.equal(url.protocol, 'postgresql:')
  assert.equal(url.hostname, '127.0.0.1')
  assert.equal(url.port, '5592')
  assert.equal(url.pathname, '/wings_us092_us087_test')
  assert.equal(url.username, 'e2e')
  assert.equal(url.password, 'e2e')
  assert.equal(url.search, '')
  assert.equal(url.hash, '')
  assert.ok(!environment.DATABASE_URL?.includes('?'), 'Query delimiter must be absent')
  assert.ok(!environment.DATABASE_URL?.includes('#'), 'Fragment delimiter must be absent')
  assert.equal(environment.PAYLOAD_DB_PUSH, 'false')
  assert.equal(environment.PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR, 'true')
  for (const [key, value] of Object.entries(environment)) {
    if (/DROP/i.test(key)) assert.notEqual(value?.toLowerCase(), 'true', key)
    if (/^E09_PREVIEW_/.test(key)) assert.ok(!value, `${key} must be absent`)
  }
  assert.ok(!environment.SMTP_HOST, 'Real SMTP must be absent')
  return url
}

export function assertUs075Database() {
  loadEnv({ path: '.env', quiet: true } as Parameters<typeof loadEnv>[0])
  return validateUs075Environment(process.env)
}
