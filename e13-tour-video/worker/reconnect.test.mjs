import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('the running Windows worker resumes polling after a controller outage', {
  skip: process.platform !== 'win32',
  timeout: 30_000,
}, async (context) => {
  const workDir = await mkdtemp(path.join(tmpdir(), 'e13-reconnect-'));
  const claims = [];
  let online = false;
  let recoveredClaims = 0;
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    claims.push(JSON.parse(body));
    if (!online) {
      request.socket.destroy();
      return;
    }
    recoveredClaims += 1;
    // A permanent auth rejection ends the worker after one successful idle poll.
    response.writeHead(recoveredClaims === 1 ? 200 : 401);
    response.end(JSON.stringify({ job: null }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const worker = spawn(process.execPath, [fileURLToPath(new URL('./run.mjs', import.meta.url))], {
    windowsHide: true,
    stdio: ['ignore', 'ignore', 'pipe'],
    env: {
      ...process.env,
      E13_WORK_DIR: workDir,
      E13_CODEX_HOME: path.join(workDir, 'codex-home'),
      E13_WORKER_TOKEN: 'local-test',
      E13_CONTROLLER_URL: 'http://127.0.0.1:' + server.address().port,
    },
    signal: context.signal,
  });
  let stderr = '';
  worker.stderr.on('data', (chunk) => {
    stderr += chunk;
    if (stderr.includes('controller_offline')) online = true;
  });
  try {
    const [code] = await once(worker, 'close');
    assert.equal(code, 1, stderr);
    assert.equal(recoveredClaims, 2, stderr);
    assert.equal(claims.length, 5);
    assert.ok(claims.every((claim) => claim.action === 'claim'));
    assert.deepEqual(claims[1], claims[0]);
    assert.deepEqual(claims[2], claims[0]);
    assert.notEqual(claims[3].commandId, claims[0].commandId);
    assert.notEqual(claims[4].commandId, claims[3].commandId);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(workDir, { recursive: true, force: true });
  }
});
