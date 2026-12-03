import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtemp, readdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { controlVideo, VideoControlError } from '@/tourVideo/controller'
import assert from 'node:assert/strict'

export async function exerciseWorker(pool: PostgresAdapter['pool']) {
  const token = 'local-fixture-worker-credential-only'
  const operator = 'local-fixture-operator-credential-only'
  const server = createServer(async (req, res) => {
    const role = req.headers.authorization === 'Bearer ' + token ? 'worker'
      : req.headers.authorization === 'Bearer ' + operator ? 'operator' : null
    if (!role || req.url !== '/api/tour-video/control') { res.writeHead(403).end(); return }
    try {
      let data = ''
      for await (const chunk of req) data += chunk
      const result = await controlVideo(pool,role,JSON.parse(data))
      res.writeHead(200, {'Content-Type':'application/json'}).end(JSON.stringify(result))
    } catch (error) {
      res.writeHead(error instanceof VideoControlError ? error.status : 500).end('{}')
    }
  })
  await new Promise<void>(resolve => server.listen(0,'127.0.0.1',resolve))
  const root = path.resolve('../e13-tour-video')
  const work = await mkdtemp(path.join(tmpdir(),'e13-worker-proof-'))
  const env = {...process.env, E13_CONTROLLER_URL:`http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    E13_WORK_DIR:work, E13_WORKER_TOKEN:token, E13_OPERATOR_TOKEN:operator, E13_YOUTUBE_TOKEN:'', E13_YOUTUBE_CHANNEL:''}
  async function invoke(file: string, args: string[], input?: string) {
    const child = spawn(process.execPath,[path.join(root,file),...args],{ env, windowsHide:true })
    let output = ''
    child.stdout.on('data', bytes => { output += bytes })
    child.stderr.on('data', bytes => { output += bytes })
    child.stdin.end(input)
    const status = await new Promise(resolve => child.once('exit',resolve))
    assert.equal(status,0,output)
    return output
  }
  try {
    await invoke('worker/run.mjs',['--once'])
    const result = await pool.query("SELECT id,state,checkpoint FROM e13_video_jobs WHERE state <> 'superseded'")
    assert.equal(result.rows.length,1)
    assert.equal(result.rows[0].state,'rendered',JSON.stringify(result.rows[0]))
    const preview = await invoke('terminal/cli.mjs',['preview',String(result.rows[0].id)])
    assert.match(preview,/tour\.mp4/)
    const tui = await invoke('terminal/cli.mjs',[], 'queue\nrunning\nneeds_input\nresults\nsystem\nexit\n')
    assert.match(tui,/Kết quả/)
    const directory = (await readdir(work,{withFileTypes:true})).find(item => item.name.match(/^[a-f0-9]{64}-/))
    assert.ok(directory)
    const output = path.join(work,directory.name,'tour.mp4')
    assert.ok((await stat(output)).size > 1000)
    console.log('Verified worker MP4:', output)
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
}
