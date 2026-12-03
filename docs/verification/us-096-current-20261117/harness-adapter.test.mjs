import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const root = 'E:/repo/WingsTravel'
const query = "SELECT json_group_array(json_object('id',id,'title',title,'evidence',evidence,'status',status)) AS data FROM story WHERE id='US-096';"
function read(adapter) {
  const result = spawnSync('powershell.exe', [
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', `${root}/scripts/harness.ps1`,
    'query', 'sql', query,
  ], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, HARNESS_RUST_CLI: adapter },
  })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, '', 'Native panic must not be hidden')
  const lines = result.stdout.trim().split(/\r?\n/u)
  return JSON.parse(lines.at(-1))
}
const expected = read(`${root}/scripts/bin/harness-cli.exe`)
const actual = read(`${root}/docs/verification/us-096-current-20261117/harness-json.ps1`)
assert.deepEqual(actual, expected, 'Adapter changed Harness data')
assert.equal(actual.length, 1)
assert.equal(actual[0].id, 'US-096')
console.log('PASS: task-local adapter preserves exact native US-096 JSON data in Windows PowerShell')
