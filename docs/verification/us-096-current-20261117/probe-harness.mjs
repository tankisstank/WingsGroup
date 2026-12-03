import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const root = 'E:/repo/WingsTravel'
const source = readFileSync(`${root}/app/scripts/plane-import.mjs`, 'utf8')
const sql = source.match(/const sql =\s*"(SELECT json_group_array[^\n]+)"/u)[1]
for (const query of ['SELECT id FROM story WHERE id=\'US-096\'', sql]) {
  const result = spawnSync('powershell.exe', [
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
    `${root}/scripts/harness.ps1`, 'query', 'sql', query,
  ], { cwd: root, encoding: 'utf8' })
  console.log(JSON.stringify({
    queryLength: query.length,
    status: result.status,
    error: result.error?.message,
    stdoutLength: result.stdout?.length,
    stderr: result.stderr,
    head: result.stdout?.slice(0, 200),
    tail: result.stdout?.slice(-200),
  }, null, 2))
}
