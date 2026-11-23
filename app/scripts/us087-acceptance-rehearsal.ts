import assert from 'node:assert/strict'
import { realpathSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]'])
export const legacyColumns = [
  'cta_owner',
  'cta_http_evidence',
  'cta_canonical_evidence',
  'cta_tracking_evidence',
  'cta_owner_approval_evidence',
] as const

export function readUs087Fixture(environment: Record<string, string | undefined> = process.env) {
  const required = (key: string) => {
    const value = environment[key]
    assert(typeof value === 'string' && value.trim().length > 0,
      `Missing required US087 fixture setting: ${key}`)
    return value
  }
  assert.equal(environment.US087_DISPOSABLE_DATABASE, 'true', 'Disposable database opt-in required')
  assert.equal(environment.PAYLOAD_DB_PUSH, 'false', 'Schema push must remain disabled')
  assert.equal(
    environment.PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR,
    'true',
    'Automatic repair must be disabled',
  )
  assert.notEqual(environment.PAYLOAD_DROP_DATABASE, 'true', 'Database reset forbidden')
  assert(
    !environment.E09_PREVIEW_STORE_URL && !environment.E09_PREVIEW_STORE_TOKEN,
    'US087 requires the supplied database, not the in-memory preview store',
  )
  const origin = new URL(required('PLAYWRIGHT_BASE_URL'))
  assert.equal(
    origin.origin,
    'http://localhost:3192',
    'Only the parent-provisioned local runtime is allowed',
  )
  assert.equal(origin.pathname, '/')
  assert(!origin.username && !origin.password && !origin.search && !origin.hash)
  const databaseURL = required('DATABASE_URL')
  let sqlitePath: string | undefined
  let engine: 'postgresql' | 'sqlite'
  if (databaseURL.startsWith('file:')) {
    engine = 'sqlite'
    const rawPath = databaseURL.slice('file:'.length)
    const resolvedPath = databaseURL.startsWith('file:///')
      ? fileURLToPath(databaseURL)
      : path.resolve(workspace, 'app', rawPath)
    sqlitePath = realpathSync(resolvedPath)
    const relative = path.relative(realpathSync(workspace), sqlitePath)
    assert(
      relative && !relative.startsWith('..') && !path.isAbsolute(relative),
      'SQLite database must be inside the candidate workspace',
    )
    assert.equal(statSync(sqlitePath).nlink, 1, 'Refusing a hard-linked database')
    assert(
      /us087/i.test(path.basename(sqlitePath)) && /test/i.test(path.basename(sqlitePath)),
      'SQLite fixture filename must contain us087 and test',
    )
    assert(!/prod(?:uction)?/i.test(path.basename(sqlitePath)), 'Production database forbidden')
  } else {
    engine = 'postgresql'
    const database = new URL(databaseURL)
    assert(
      ['postgres:', 'postgresql:'].includes(database.protocol),
      'Local PostgreSQL or SQLite required',
    )
    assert(loopbackHosts.has(database.hostname), 'Remote databases forbidden')
    const name = decodeURIComponent(database.pathname.slice(1))
    assert(
      /us087/i.test(name) && /test/i.test(name) && !/prod(?:uction)?/i.test(name),
      'PostgreSQL database name must contain us087 and test and must not contain prod',
    )
    assert(!database.search && !database.hash, 'Database overrides/query options forbidden')
  }
  const email = required('US087_E2E_EDITOR_EMAIL')
  assert.equal(email, 'us087-editor@example.invalid', 'Only the dedicated test identity is allowed')
  const password = required('US087_E2E_EDITOR_PASSWORD')
  const pageID = required('US087_E2E_PAGE_ID')
  const versionID = required('US087_E2E_BASELINE_VERSION_ID')
  assert(
    /^[1-9]\d*$/.test(pageID) && /^[1-9]\d*$/.test(versionID),
    'Positive numeric fixture IDs required',
  )
  const publicPath = required('US087_E2E_PUBLIC_PATH')
  const publicURL = new URL(publicPath, origin)
  assert(publicPath.startsWith('/') && !publicPath.startsWith('//'))
  assert.equal(publicURL.origin, origin.origin, 'Public fixture must remain local')
  assert(!publicPath.includes('\\') && !/[\u0000-\u001f\u007f]/u.test(publicPath))
  return {
    databaseURL,
    email,
    engine,
    origin: origin.origin,
    pageID,
    password,
    publicPath,
    sqlitePath,
    versionID,
  }
}

type Fixture = ReturnType<typeof readUs087Fixture>
type Row = Record<string, unknown>

export async function readUs087History(fixture: Fixture): Promise<{ engine: string; rows: Row[] }> {
  // Recheck environment immediately before opening a database; no Payload config is imported.
  const checked = readUs087Fixture()
  assert.equal(checked.databaseURL, fixture.databaseURL)
  const historySQL = `
    SELECT profiles.id, profiles._parent_id, profiles._locale, profiles.brand_key,
      profiles.cta_owner, profiles.cta_http_evidence, profiles.cta_canonical_evidence,
      profiles.cta_tracking_evidence, profiles.cta_owner_approval_evidence
    FROM _wg_eco_profiles_v profiles
    JOIN _wg_ecosystem_v ecosystem ON ecosystem.id = profiles._parent_id
    JOIN _pages_v versions ON versions.id = ecosystem._parent_id
    WHERE versions.id = ${fixture.versionID} AND versions.parent_id = ${fixture.pageID}
    ORDER BY profiles.id
  `
  const verifyRows = (rows: Row[]) => {
    assert(rows.length >= 2, 'Baseline historical version/profile rows missing')
    const wingsPlus = rows.filter((row) => row.brand_key === 'wingsplus' && row._locale === 'vi')
    assert.equal(wingsPlus.length, 1, 'Exactly one VI historical WingsPlus row required')
    for (const column of legacyColumns) {
      assert.equal(typeof wingsPlus[0][column], 'string', `Historical sentinel missing: ${column}`)
      assert(
        String(wingsPlus[0][column]).startsWith('us087-history-'),
        `Non-test historical data: ${column}`,
      )
    }
    return { engine: fixture.engine, rows }
  }
  if (fixture.engine === 'sqlite') {
    const { DatabaseSync } = await import('node:sqlite')
    const database = new DatabaseSync(fixture.sqlitePath!, { readOnly: true })
    try {
      for (const table of ['wg_eco_profiles', '_wg_eco_profiles_v']) {
        const columns = database.prepare(`PRAGMA table_info('${table}')`).all()
        for (const column of legacyColumns) {
          const definition = columns.find((entry) => entry.name === column)
          assert(definition, `Retained column missing: ${table}.${column}`)
          assert.equal(
            Number(definition.notnull),
            0,
            `Retained column must remain nullable: ${column}`,
          )
        }
      }
      return verifyRows(database.prepare(historySQL).all())
    } finally {
      database.close()
    }
  }
  const require = createRequire(import.meta.url)
  const { Pool } = createRequire(require.resolve('@payloadcms/db-postgres'))('pg') as {
    Pool: new (options: { connectionString: string; options: string }) => {
      query: (statement: string) => Promise<{ rows: Row[] }>
      end: () => Promise<void>
    }
  }
  const pool = new Pool({
    connectionString: fixture.databaseURL,
    options: '-c default_transaction_read_only=on',
  })
  try {
    const definitions = await pool.query(`
      SELECT table_name, column_name, is_nullable FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name IN ('wg_eco_profiles', '_wg_eco_profiles_v')
    `)
    for (const table of ['wg_eco_profiles', '_wg_eco_profiles_v']) {
      for (const column of legacyColumns) {
        const definition = definitions.rows.find(
          (entry) => entry.table_name === table && entry.column_name === column,
        )
        assert(definition, `Retained column missing: ${table}.${column}`)
        assert.equal(
          definition.is_nullable,
          'YES',
          `Retained column must remain nullable: ${column}`,
        )
      }
    }
    return verifyRows((await pool.query(historySQL)).rows)
  } finally {
    await pool.end()
  }
}

function checkGuards() {
  const safe: Record<string, string | undefined> = {
    DATABASE_URL: 'postgresql://test:test@127.0.0.1:15487/wings_us087_test',
    PAYLOAD_DB_PUSH: 'false',
    PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR: 'true',
    PLAYWRIGHT_BASE_URL: 'http://localhost:3192',
    US087_DISPOSABLE_DATABASE: 'true',
    US087_E2E_BASELINE_VERSION_ID: '2',
    US087_E2E_EDITOR_EMAIL: 'us087-editor@example.invalid',
    US087_E2E_EDITOR_PASSWORD: 'test-only',
    US087_E2E_PAGE_ID: '1',
    US087_E2E_PUBLIC_PATH: '/',
  }
  assert.equal(readUs087Fixture(safe).engine, 'postgresql')
  const rejected = [
    { US087_DISPOSABLE_DATABASE: undefined },
    { DATABASE_URL: 'postgresql://test:test@remote.invalid/wings_us087_test' },
    { DATABASE_URL: 'postgresql://test:test@127.0.0.1/wings_prod_us087_test' },
    { DATABASE_URL: 'postgresql://test:test@127.0.0.1/wings' },
    { DATABASE_URL: 'postgresql://test:test@127.0.0.1/wings_us087_test?host=remote.invalid' },
    { DATABASE_URL: 'libsql://remote.invalid/wings_us087_test' },
    { PLAYWRIGHT_BASE_URL: 'https://wingsgroup.vn' },
    { US087_E2E_EDITOR_EMAIL: 'real@wingsgroup.vn' },
    { US087_E2E_PUBLIC_PATH: '//remote.invalid' },
    { US087_E2E_PAGE_ID: '1 OR 1=1' },
    { PAYLOAD_DB_PUSH: 'true' },
    { PAYLOAD_DROP_DATABASE: 'true' },
    { E09_PREVIEW_STORE_TOKEN: 'unexpected' },
  ]
  for (const override of rejected) {
    assert.throws(() => readUs087Fixture({ ...safe, ...override }))
  }
  console.log(
    `[US087] PASS ${rejected.length} unsafe fixture configurations rejected; no database opened`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.equal(
    process.argv[2],
    '--self-check',
    'Only --self-check is supported; provisioning belongs to parent',
  )
  checkGuards()
}
