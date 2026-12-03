import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createWorkerClient } from './lease-client.mjs';
import { approveUnlisted, uploadPrivate, YouTubeAuthorizationError } from '../delivery/youtube.mjs';

const HEARTBEAT_MS = 15_000;
const COMMAND_TIMEOUT_MS = 12_000;
const STALL_MS = 120_000;
const LOCK_PORT = 43113;
const here = path.dirname(fileURLToPath(import.meta.url));
const once = process.argv.includes('--once');
const shutdown = new AbortController();

class WorkerError extends Error {
  constructor(reason, state = 'failed') {
    super(reason);
    this.state = state;
  }
}

function required(name) {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new WorkerError(`missing_${name}`);
  }
  return value;
}

function childEnvironment(workDir) {
  const allowed = new Set([
    'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'SYSTEMDRIVE', 'COMSPEC',
    'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA',
    'PROGRAMDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)', 'PROGRAMW6432',
    'E13_CODEX_BIN', 'E13_CODEX_MODEL', 'E13_GEONAMES_FILE', 'E13_CACHE_DIR',
  ]);
  const env = {};
  for (const [name, value] of Object.entries(process.env)) {
    const canonical = name.toUpperCase();
    if (allowed.has(canonical)) {
      env[canonical] = value;
    }
  }
  if (process.env.E13_CODEX_HOME) {
    const home = path.resolve(process.env.E13_CODEX_HOME);
    env.E13_CODEX_HOME = home;
    env.CODEX_HOME = home;
  } else {
    env.E13_CODEX_HOME = path.join(workDir, 'codex-home');
    env.CODEX_HOME = env.E13_CODEX_HOME;
  }
  return env;
}

function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(
      (key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`,
    ).join(',')}}`;
  }
  return JSON.stringify(value);
}

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}

async function writeJson(file, value) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    const handle = await fs.open(temporary, 'wx');
    try {
      await handle.writeFile(JSON.stringify(value), 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(temporary, file);
  } finally {
    await fs.rm(temporary, { force: true });
  }
}

async function acquireLock() {
  const server = createServer((socket) => socket.destroy());
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen({ host: '127.0.0.1', port: LOCK_PORT, exclusive: true }, resolve);
  });
  return server;
}

async function withDeadline(operation) {
  const timer = new AbortController();
  try {
    return await Promise.race([
      Promise.resolve().then(operation),
      delay(COMMAND_TIMEOUT_MS, undefined, { signal: timer.signal }).then(() => {
        throw new WorkerError('controller_timeout');
      }),
    ]);
  } finally {
    timer.abort();
  }
}

function createLease(command, job) {
  const controller = new AbortController();
  const fields = { jobId: job.id, leaseToken: job.lease_token };
  let pendingHeartbeat;
  let stopped = false;

  function check() {
    shutdown.signal.throwIfAborted();
    controller.signal.throwIfAborted();
  }

  function heartbeat() {
    check();
    pendingHeartbeat ??= withDeadline(() => command('heartbeat', fields))
      .then((result) => {
        if (result?.fenced || result?.ok === false || result?.error) {
          throw new WorkerError('lease_lost');
        }
        check();
      })
      .catch(() => {
        controller.abort(new WorkerError('lease_lost'));
        throw controller.signal.reason;
      })
      .finally(() => {
        pendingHeartbeat = undefined;
      });
    return pendingHeartbeat;
  }

  const interval = setInterval(() => {
    if (!stopped && !controller.signal.aborted && !shutdown.signal.aborted) {
      void heartbeat().catch(() => {});
    }
  }, HEARTBEAT_MS);

  return {
    signal: AbortSignal.any([shutdown.signal, controller.signal]),
    check,
    async checkpoint(checkpoint) {
      check();
      await withDeadline(() => command('checkpoint', { ...fields, checkpoint }));
    },
    async refresh() {
      if (pendingHeartbeat) {
        await pendingHeartbeat;
      }
      await heartbeat();
    },
    async finish(action, outcome) {
      await this.refresh();
      stopped = true;
      clearInterval(interval);
      check();
      const result = await withDeadline(() => command(action, { ...fields, ...outcome }));
      if (result?.fenced || result?.ok === false || result?.error) {
        throw new WorkerError('terminal_mutation_rejected');
      }
    },
    stop() {
      stopped = true;
      clearInterval(interval);
    },
  };
}

async function killTree(child, env) {
  if (!child.pid) {
    return;
  }
  const executable = path.join(env.SYSTEMROOT, 'System32', 'taskkill.exe');
  const killed = await new Promise((resolve) => {
    const killer = spawn(executable, ['/PID', String(child.pid), '/T', '/F'], {
      env,
      windowsHide: true,
      stdio: 'ignore',
      shell: false,
    });
    const timeout = setTimeout(() => killer.kill(), 10_000);
    killer.once('error', () => resolve(false));
    killer.once('close', (code) => {
      clearTimeout(timeout);
      resolve(code === 0);
    });
  });
  if (!killed && child.exitCode === null && child.signalCode === null) {
    child.kill();
    if (!shutdown.signal.aborted) {
      shutdown.abort(new WorkerError('process_tree_termination_failed'));
    }
  }
}

function runProcess(executable, args, options) {
  const { cwd, env, signal, timeout, stall, input, capture, reason } = options;
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd, env, windowsHide: true, shell: false,
      stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'ignore'],
    });
    let failure;
    let termination;
    let deadline;
    let watchdog;
    let size = 0;
    let progress = -1;
    let tail = '';
    const chunks = [];

    function stop(error) {
      if (!failure) {
        failure = error;
        termination = killTree(child, env);
      }
    }

    function abort() {
      stop(signal.reason);
    }

    if (timeout) {
      deadline = setTimeout(() => stop(new WorkerError(`${reason}_timeout`)), timeout);
    }
    if (stall) {
      watchdog = setTimeout(() => stop(new WorkerError(`${reason}_stalled`)), stall);
    }
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) {
      abort();
    }
    child.stdout.on('data', (chunk) => {
      if (capture) {
        size += chunk.length;
        if (size > 8 * 1024 * 1024) {
          stop(new WorkerError(`${reason}_output_limit`));
          return;
        }
        chunks.push(chunk);
      }
      if (watchdog) {
        const lines = (tail + chunk.toString()).split(/[\r\n]+/);
        tail = lines.pop().slice(-4096);
        for (const line of lines) {
          const match = line.match(
            /(?:\bRendered\s+|\bEncoded\s+)(\d+)\s*\/|\bout_time_us=(\d+)/i,
          );
          if (match) {
            const phase = /^.*\bEncoded\s/i.test(line) ? 1e9 : 0;
            const next = phase + Number(match[1] ?? match[2]);
            if (next > progress) {
              progress = next;
              watchdog.refresh();
            }
          }
        }
      }
    });
    if (input !== undefined) {
      child.stdin.on('error', () => {});
      child.stdin.end(input, 'utf8');
    }
    child.once('error', () => {
      failure ??= new WorkerError(`${reason}_spawn_failed`);
    });
    child.once('close', async (code) => {
      clearTimeout(deadline);
      clearTimeout(watchdog);
      signal.removeEventListener('abort', abort);
      try {
        await termination;
        if (failure || code !== 0) {
          throw failure ?? new WorkerError(`${reason}_failed`);
        }
        signal.throwIfAborted();
        resolve(capture ? Buffer.concat(chunks).toString('utf8') : undefined);
      } catch (error) {
        reject(error);
      }
    });
  });
}

function validVideoId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value);
}

function isDraft(job) {
  return job.snapshot.visibility !== 'published' || job.draft === true || job.isDraft === true ||
    job.snapshot.draft === true || job.snapshot.isDraft === true ||
    job.snapshot.status === 'draft' || job.snapshot.state === 'draft' ||
    job.identity === 'draft' || job.identity?.draft === true ||
    job.identity?.status === 'draft';
}

async function processJob(job, lease, config) {
  if (!['running', 'releasing'].includes(job.state) ||
      typeof job.digest !== 'string' || !job.digest ||
      !job.snapshot || typeof job.snapshot.title !== 'string' ||
      !job.snapshot.title.trim() || job.snapshot.itinerary == null) {
    throw new WorkerError('invalid_snapshot', 'needs_input');
  }

  const binding = hash(canonicalJson({
    id: job.id,
    digest: job.digest,
    identity: job.identity ?? null,
    snapshot: job.snapshot,
  }));
  const directory = path.join(config.workDir, `${hash(job.digest)}-${hash(String(job.id))}`);
  await fs.mkdir(directory, { recursive: true });
  const deliveryFile = path.join(directory, 'delivery.json');
  const existingDelivery = await readJson(deliveryFile);
  const delivery = existingDelivery?.binding === binding &&
    existingDelivery.channelId === config.channelId ? existingDelivery : null;
  const youtubeEnabled = Boolean(config.accessToken && config.channelId);
  if (job.checkpoint?.deliveryStarted && !delivery) {
    throw new WorkerError('Missing local resumable-upload receipt. Reconcile the existing private upload.', 'needs_input');
  }
  const draft = isDraft(job);

  if (job.state === 'releasing') {
    if (draft || !youtubeEnabled || !validVideoId(job.video_id) ||
        delivery?.videoId !== job.video_id) {
      throw new WorkerError('approval_input_mismatch', 'needs_input');
    }
    await lease.refresh();
    await approveUnlisted({
      videoId: job.video_id,
      accessToken: config.accessToken,
      channelId: config.channelId,
    });
    lease.check();
    return { state: 'ready', videoId: job.video_id };
  }

  const options = { env: config.env, signal: lease.signal };
  const manifestFile = path.join(directory, 'manifest.json');
  const manifestRecord = await readJson(manifestFile);
  let manifest = manifestRecord?.binding === binding ? manifestRecord.manifest : null;
  if (!manifest || typeof manifest !== 'object') {
    const output = await runProcess('node.exe', [path.resolve(here, '../manifest/extract.mjs')], {
      ...options,
      cwd: directory,
      timeout: 180_000,
      capture: true,
      input: JSON.stringify({title: job.snapshot.title, itinerary: job.snapshot.itinerary}),
      reason: 'manifest_extract',
    });
    try {
      manifest = JSON.parse(output);
    } catch {
      throw new WorkerError('invalid_manifest', 'needs_input');
    }
    if (manifest?.state === 'needs_input') {
      throw new WorkerError(String(manifest.reason).slice(0, 500), 'needs_input');
    }
    if (!Array.isArray(manifest?.legs) || !manifest.legs.length) {
      throw new WorkerError('invalid_manifest', 'needs_input');
    }
    await writeJson(manifestFile, { binding, manifest });
  }

  const props = path.join(directory, 'props.json');
  if (process.env.E13_MEDIA_CATALOG) {
    const catalog = JSON.parse(await fs.readFile(process.env.E13_MEDIA_CATALOG, 'utf8'));
    manifest = { ...manifest, legs: manifest.legs.map(leg => {
      const asset = catalog[leg.to.name];
      return asset?.approvedForVideo === true && asset.credit && asset.file
        ? { ...leg, image:asset.file, imageCredit:asset.credit } : leg;
    }) };
  }
  const output = path.join(directory, 'tour.mp4');
  const renderFile = path.join(directory, 'render.json');
  const composition = path.resolve(here, '../reference-v5');
  const revision = createHash('sha256');
  for (const name of ['dynamic-entry.tsx','captions.ts','geography.json','bun.lock']) {
    revision.update(await fs.readFile(path.join(composition, name)));
  }
  const renderBinding = hash(canonicalJson({ binding, manifest, template: revision.digest('hex') }));
  const decode = (file) => runProcess('ffmpeg.exe', [
    '-nostdin', '-v', 'error', '-xerror', '-err_detect', 'explode',
    '-progress', 'pipe:1', '-i', file, '-map', '0:v', '-map', '0:a?',
    '-f', 'null', 'NUL',
  ], { ...options, cwd: directory, stall: STALL_MS, reason: 'video_decode' });

  let reusable = false;
  if ((await readJson(renderFile))?.binding === renderBinding) {
    try {
      await decode(output);
      reusable = true;
    } catch {
      lease.check();
    }
  }
  if (!reusable) {
    await fs.rm(renderFile, { force: true });
    await writeJson(props, { manifest });
    const temporary = path.join(directory, `${randomUUID()}.mp4`);
    try {
      await runProcess('pwsh.exe', [
        '-NoProfile','-NonInteractive','-File',path.join(here,'render.ps1'),
        '-WorkerProcessId',String(process.pid),'-Destination',temporary,'-Props',props,
      ], {
        ...options,
        cwd: path.resolve(here, '../reference-v5'),
        stall: STALL_MS,
        reason: 'render',
      });
      await decode(temporary);
      lease.check();
      await fs.rename(temporary, output);
      await writeJson(renderFile, { binding: renderBinding });
    } finally {
      await fs.rm(temporary, { force: true });
    }
  }

  await lease.checkpoint({ renderVerified: true });
  if (draft || !youtubeEnabled) {
    return { state: 'rendered', videoId: null };
  }
  if (validVideoId(delivery?.videoId)) {
    return { state: 'private_pending_approval', videoId: delivery.videoId };
  }
  if (job.video_id != null) {
    throw new WorkerError('unverified_existing_video', 'needs_input');
  }

  let saveQueue = Promise.resolve();
  let accepting = true;
  const base = { binding, channelId: config.channelId };
  function saveCheckpoint(checkpoint) {
    if (!accepting) {
      return Promise.reject(new WorkerError('upload_checkpoint_closed'));
    }
    const copy = structuredClone(checkpoint);
    saveQueue = saveQueue.then(() => writeJson(deliveryFile, { ...base, checkpoint: copy }));
    return saveQueue.then(() => lease.refresh());
  }

  let uploaded;
  if (!delivery) await writeJson(deliveryFile, base);
  await lease.checkpoint({ deliveryStarted: true });
  await lease.refresh();
  try {
    uploaded = await uploadPrivate({
      file: output,
      checkpoint: delivery?.checkpoint ?? null,
      saveCheckpoint,
      accessToken: config.accessToken,
      channelId: config.channelId,
      title: job.snapshot.title,
      description: typeof job.snapshot.description === 'string' ? job.snapshot.description : '',
    });
  } finally {
    accepting = false;
    await saveQueue;
  }
  if (uploaded?.processingStatus === 'pending') {
    throw new WorkerError('YouTube is processing the private upload; retry the upload stage.');
  }
  if (!validVideoId(uploaded?.videoId) || uploaded.processingStatus !== 'succeeded') {
    throw new WorkerError('invalid_uploaded_video_id');
  }
  await writeJson(deliveryFile, { ...base, videoId: uploaded.videoId });
  lease.check();
  return { state: 'private_pending_approval', videoId: uploaded.videoId };
}

async function main() {
  if (process.platform !== 'win32') {
    throw new WorkerError('windows_required');
  }
  const workDir = path.resolve(required('E13_WORK_DIR'));
  const config = {
    workDir,
    env: childEnvironment(workDir),
    accessToken: process.env.E13_YOUTUBE_TOKEN,
    channelId: process.env.E13_YOUTUBE_CHANNEL,
  };
  required('SYSTEMROOT');
  const command = createWorkerClient({
    url: required('E13_CONTROLLER_URL'),
    token: required('E13_WORKER_TOKEN'),
  });
  const lock = await acquireLock();
  try {
    await fs.mkdir(workDir, { recursive: true });
    await fs.mkdir(config.env.CODEX_HOME, { recursive: true });
    do {
      const claimToken = randomUUID();
      let claim;
      try {
        claim = await withDeadline(() => command('claim', { leaseToken: claimToken }));
      } catch (error) {
        if (once || [400,401,403].includes(error.status)) throw error;
        console.error('controller_offline');
        await delay(3000, undefined, {signal:shutdown.signal});
        continue;
      }
      if (claim?.ok === false || claim?.error) {
        throw new WorkerError('claim_rejected');
      }
      const job = claim?.job;
      if (job) {
        if (job.id == null || typeof job.lease_token !== 'string' || !job.lease_token) {
          throw new WorkerError('invalid_lease');
        }
        const lease = createLease(command, job);
        try {
          let result;
          try {
            await lease.refresh();
            result = await processJob(job, lease, config);
          } catch (error) {
            if (lease.signal.aborted) {
              if (!shutdown.signal.aborted) {
                console.error('lease_lost');
              }
            } else {
              const reportable = error instanceof WorkerError || error instanceof YouTubeAuthorizationError;
              const reason = reportable ? error.message : 'job_operation_failed';
              await lease.finish('fail', {
                state: error instanceof WorkerError ? error.state : 'failed',
                reason,
              });
            }
          }
          if (result) {
            await lease.finish('complete', result);
          }
        } catch (error) {
          if (once) throw error;
          // The receipt or lease expiry resolves an uncertain terminal command.
          console.error('terminal_receipt_unconfirmed');
        } finally {
          lease.stop();
        }
      } else if (!once) {
        await delay(3_000, undefined, { signal: shutdown.signal });
      }
    } while (!once && !shutdown.signal.aborted);
  } finally {
    await new Promise((resolve) => lock.close(resolve));
  }
}

for (const name of ['SIGINT', 'SIGTERM', 'SIGBREAK']) {
  process.on(name, () => shutdown.abort(new WorkerError('shutdown')));
}

try {
  await main();
} catch (error) {
  if (shutdown.signal.reason?.message !== 'shutdown') {
    console.error(error instanceof WorkerError ? error.message :
      error.code === 'EADDRINUSE' ? 'worker_lock_unavailable' : 'worker_failed');
    process.exitCode = 1;
  }
}
