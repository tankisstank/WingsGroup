import { createHash } from 'node:crypto'

type Role = 'worker' | 'operator' | 'approver'
type ObjectValue = Record<string, unknown>
type State =
  | 'queued'
  | 'running'
  | 'paused'
  | 'rendered'
  | 'private_pending_approval'
  | 'releasing'
  | 'ready'
  | 'failed'
  | 'needs_input'
  | 'canceled'
  | 'superseded'

type Job = {
  id: string
  identity: string
  digest: string
  snapshot: unknown
  state: State
  checkpoint: ObjectValue | null
  lease_token: string | null
  lease_valid: boolean
  video_id: string | null
  approved: boolean
  created_at: Date
  updated_at: Date
}

export class VideoControlError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
    this.name = 'VideoControlError'
  }
}

const actions = {
  worker: ['claim', 'heartbeat', 'checkpoint', 'complete', 'fail'],
  operator: ['pause', 'resume', 'cancel', 'retry', 'pause-worker', 'resume-worker'],
  approver: ['approve'],
} as const

const reasons: Record<State, string> = {
  queued: 'Waiting for a worker',
  running: 'Render or upload in progress',
  paused: 'Paused by an operator',
  rendered: 'Render stage complete',
  private_pending_approval: 'Private upload awaiting approval',
  releasing: 'Approved publication pending',
  ready: 'Publication complete',
  failed: 'Worker reported a failure',
  needs_input: 'Itinerary requires operator input',
  canceled: 'Canceled by an operator',
  superseded: 'Replaced by a newer job',
}

const jobColumns = `
  id::text AS id, identity, digest, snapshot, state, checkpoint,
  lease_token::text AS lease_token,
  COALESCE(lease_until > clock_timestamp(), false) AS lease_valid,
  video_id, approved, created_at, updated_at
`

const previewColumns = "id::text AS id, state, approved, digest, video_id, created_at, updated_at, checkpoint->>'reason' AS reason"
const leaseDuration = "interval '60 seconds'"
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function requireCondition(
  condition: unknown,
  message: string,
  status = 409,
): asserts condition {
  if (!condition) {
    throw new VideoControlError(status, message)
  }
}

function stringField(input: ObjectValue, key: string, max = 200): string {
  const value = input[key]
  requireCondition(
    typeof value === 'string' && value.length > 0 && value.length <= max &&
      !value.includes('\0'),
    `Invalid ${key}`,
    400,
  )
  return value
}

function jobId(input: ObjectValue): string {
  const value = input.jobId
  const id = typeof value === 'number' && Number.isSafeInteger(value)
    ? String(value)
    : value
  requireCondition(
    typeof id === 'string' && /^[1-9][0-9]{0,18}$/.test(id) &&
      BigInt(id) <= 9223372036854775807n,
    'Invalid jobId',
    400,
  )
  return id
}

function leaseToken(input: ObjectValue): string {
  const value = stringField(input, 'leaseToken', 36)
  requireCondition(uuidPattern.test(value), 'Invalid leaseToken', 400)
  return value.toLowerCase()
}

function canonicalJson(value: unknown, depth = 0): string {
  requireCondition(depth <= 40, 'Command body is too deeply nested', 400)
  if (value === null || typeof value === 'string' || typeof value === 'boolean' ||
      (typeof value === 'number' && Number.isFinite(value))) {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${Array.from(value, item => canonicalJson(item, depth + 1)).join(',')}]`
  }
  requireCondition(isObject(value), 'Command body must contain JSON values', 400)
  const keys = Object.keys(value).sort()
  return `{${keys.map(key =>
    `${JSON.stringify(key)}:${canonicalJson(value[key], depth + 1)}`,
  ).join(',')}}`
}

function isObject(value: unknown): value is ObjectValue {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const prototype: unknown = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function preview(job: Pick<Job, 'id' | 'state' | 'approved' | 'created_at' | 'updated_at'>) {
  const details = job as Partial<Job> & { reason?: string }
  return {
    id: job.id,
    state: job.state,
    status: job.state,
    reason: details.reason || details.checkpoint?.reason || reasons[job.state],
    digest: details.digest,
    resultUrl: job.state === 'ready' && job.approved && details.video_id
      ? `https://www.youtube.com/watch?v=${details.video_id}` : undefined,
    approved: job.approved,
    createdAt: new Date(job.created_at).toISOString(),
    updatedAt: new Date(job.updated_at).toISOString(),
  }
}

function workerClaim(job: Job, token: string) {
  return {
    ...preview(job),
    stage: job.state === 'releasing' ? 'approval' : workStage(job),
    identity: job.identity,
    digest: job.digest,
    snapshot: job.snapshot,
    checkpoint: job.checkpoint,
    video_id: job.video_id,
    lease_token: token,
  }
}

function workStage(job: Job): 'render' | 'upload' {
  return job.checkpoint?.stage === 'upload' ? 'upload' : 'render'
}

function canPublish(job: Job): boolean {
  const identity: unknown = JSON.parse(job.identity)
  return Array.isArray(identity) && identity.length === 5 &&
    identity[2] === 'vi' && identity[3] === 'published'
}

function releaseAuthorized(job: Job): boolean {
  return job.state === 'releasing' && job.approved === true &&
    job.checkpoint?.approvalRequested === true && Boolean(job.video_id) &&
    canPublish(job)
}

/**
 * list and preview return redacted job summaries. Mutations require commandId.
 * Claim takes a fresh caller-generated UUID in leaseToken. Worker commands
 * against a job take jobId and the UUID used to claim it.
 */
export async function controlVideo(
  pool: import('@payloadcms/db-postgres').PostgresAdapter['pool'],
  role: Role,
  input: Record<string, unknown>,
) {
  requireCondition(Object.hasOwn(actions, role), 'Unknown role', 403)
  const action = stringField(input, 'action')

  if (action === 'list') {
    if (input.view === 'system') {
      const result = await pool.query('SELECT paused,last_worker_poll FROM e13_video_control WHERE singleton')
      return { jobs: [], system: result.rows[0] }
    }
    const filters: Record<string, State[]> = {
      queue: ['queued','paused'], running: ['running','releasing'], needs_input: ['failed','needs_input'],
      results: ['rendered','private_pending_approval','ready','superseded','canceled'],
    }
    const states = typeof input.view === 'string' && Object.hasOwn(filters,input.view) ? filters[input.view] : undefined
    const { rows } = await pool.query<Pick<Job, 'id' | 'state' | 'approved' | 'created_at' | 'updated_at'>>(
      `SELECT ${previewColumns} FROM e13_video_jobs
       WHERE ($1::text[] IS NULL OR state=ANY($1::text[]))
       ORDER BY updated_at DESC, id DESC LIMIT 100`, [states ?? null],
    )
    return { jobs: rows.map(preview) }
  }

  if (action === 'preview' || action === 'detail') {
    const { rows } = await pool.query<Pick<Job, 'id' | 'state' | 'approved' | 'created_at' | 'updated_at'>>(
      `SELECT ${previewColumns} FROM e13_video_jobs WHERE id = $1`,
      [jobId(input)],
    )
    requireCondition(rows[0], 'Job not found', 404)
    return { job: preview(rows[0]) }
  }

  requireCondition((actions[role] as readonly string[]).includes(action), 'Action forbidden', 403)
  const commandId = stringField(input, 'commandId')
  const requestHash = createHash('sha256').update(canonicalJson(input)).digest('hex')
  const token = role === 'worker' ? leaseToken(input) : null
  const laneCommand = action === 'pause-worker' || action === 'resume-worker'
  const id = action === 'claim' || laneCommand ? null : jobId(input)
  const client = await pool.connect()

  let discardConnection = false
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [
      JSON.stringify(['e13_video_commands', role, commandId]),
    ])

    const previous = await client.query<{
      request_hash: string
      result: { job?: ReturnType<typeof preview> | null; claimedId?: string }
    }>(
      `SELECT request_hash, result FROM e13_video_commands
       WHERE role = $1 AND command_id = $2`,
      [role, commandId],
    )

    let result: { job: ReturnType<typeof preview> | ReturnType<typeof workerClaim> | null }
    let storedResult: { job: ReturnType<typeof preview> | null } | { claimedId: string }

    if (previous.rows[0]) {
      const replay = previous.rows[0]
      requireCondition(replay.request_hash === requestHash, 'Command ID already used with a different body')
      if (action === 'claim' && replay.result.claimedId) {
        const current = await client.query<Job>(
          `SELECT ${jobColumns} FROM e13_video_jobs
           WHERE id = $1 AND lease_token = $2 AND lease_until > clock_timestamp()
             AND state IN ('running', 'releasing')
           FOR UPDATE`,
          [replay.result.claimedId, token],
        )
        const job = current.rows[0]
        requireCondition(job?.lease_valid, 'Claim lease has expired or changed')
        requireCondition(job.state !== 'releasing' || releaseAuthorized(job), 'Publication is not authorized')
        result = { job: workerClaim(job, token!) }
      } else {
        result = { job: replay.result.job ?? null }
      }
      await client.query('COMMIT')
      return result
    }

    if (laneCommand) {
      await client.query('UPDATE e13_video_control SET paused=$1 WHERE singleton',[action === 'pause-worker'])
      result = storedResult = { job: null }
    } else if (action === 'claim') {
      await client.query('UPDATE e13_video_control SET last_worker_poll=clock_timestamp() WHERE singleton')
      const eligible = await client.query<Job>(
        `SELECT ${jobColumns} FROM e13_video_jobs
         WHERE NOT (SELECT paused FROM e13_video_control WHERE singleton)
           AND (state = 'queued'
            OR (state IN ('running', 'releasing')
                AND (lease_until IS NULL OR lease_until <= clock_timestamp())))
         ORDER BY created_at, id
         LIMIT 1 FOR UPDATE SKIP LOCKED`,
      )
      const job = eligible.rows[0]
      result = { job: null }
      storedResult = { job: null }

      if (job) {
        requireCondition(job.state !== 'releasing' || releaseAuthorized(job), 'Publication is not authorized')
        requireCondition(job.lease_token !== token, 'Claim requires a fresh lease token')
        const claimed = await client.query<Job>(
          `UPDATE e13_video_jobs
           SET state = $2, lease_token = $3,
               lease_until = clock_timestamp() + ${leaseDuration},
               updated_at = clock_timestamp()
           WHERE id = $1 RETURNING ${jobColumns}`,
          [job.id, job.state === 'releasing' ? 'releasing' : 'running', token],
        )
        result = { job: workerClaim(claimed.rows[0], token!) }
        storedResult = { claimedId: job.id }
      }
    } else {
      const locked = await client.query<Job>(
        `SELECT ${jobColumns} FROM e13_video_jobs WHERE id = $1 FOR UPDATE`,
        [id],
      )
      const job = locked.rows[0]
      requireCondition(job, 'Job not found', 404)
      requireCondition(job.state !== 'superseded' && job.state !== 'canceled' && job.state !== 'ready',
        'Job is terminal')

      let state: State = job.state
      let checkpoint = job.checkpoint
      let approved = job.approved
      let videoId = job.video_id
      let keepLease = false

      if (role === 'worker') {
        requireCondition(
          (job.state === 'running' || job.state === 'releasing') &&
            job.lease_token === token && job.lease_valid,
          'Lease has expired or changed',
        )
        const releasing = job.state === 'releasing'
        requireCondition(!releasing || releaseAuthorized(job), 'Publication is not authorized')

        switch (action) {
          case 'heartbeat':
            keepLease = true
            break
          case 'checkpoint': {
            const patch = input.checkpoint
            requireCondition(isObject(patch), 'Invalid checkpoint', 400)
            requireCondition(
              !Object.hasOwn(patch, 'approvalRequested') && !Object.hasOwn(patch, 'stage'),
              'Checkpoint contains a reserved field',
              400,
            )
            checkpoint = { ...checkpoint, ...patch }
            keepLease = true
            break
          }
          case 'complete':
            checkpoint = { ...checkpoint }
            delete checkpoint.reason
            if (releasing) {
              requireCondition(stringField(input, 'videoId') === videoId, 'Video ID does not match')
              state = 'ready'
            } else if (input.state === 'private_pending_approval' && canPublish(job)) {
              videoId = stringField(input, 'videoId')
              requireCondition(/^[A-Za-z0-9_-]{11}$/.test(videoId), 'Invalid video ID', 400)
              state = 'private_pending_approval'
            } else {
              state = 'rendered'
            }
            break
          case 'fail':
            state = releasing ? 'private_pending_approval' : input.state === 'needs_input' ? 'needs_input' : 'failed'
            checkpoint = { ...checkpoint, reason: stringField(input, 'reason', 500) }
            if (releasing) {
              approved = false
              checkpoint = { ...checkpoint }
              delete checkpoint.approvalRequested
            }
            break
        }
      } else if (action === 'approve') {
        requireCondition(job.state === 'private_pending_approval' && videoId && canPublish(job),
          'Job has no private video eligible for approval')
        if (Object.hasOwn(input, 'videoId')) {
          requireCondition(stringField(input, 'videoId') === videoId, 'Video ID does not match')
        }
        checkpoint = { ...checkpoint, approvalRequested: true }
        approved = true
        state = 'releasing'
      } else {
        switch (action) {
          case 'pause':
            requireCondition(job.state === 'queued' || job.state === 'running', 'Job cannot be paused')
            state = 'paused'
            break
          case 'resume':
            requireCondition(job.state === 'paused', 'Only paused jobs can be resumed')
            state = 'queued'
            break
          case 'cancel':
            state = 'canceled'
            break
          case 'retry': {
            const stage = stringField(input, 'stage')
            requireCondition(stage === 'render' || stage === 'upload', 'Invalid retry stage', 400)
            requireCondition(stage === 'upload' || !job.checkpoint?.deliveryStarted, 'Reconcile the existing upload before rendering again')
            requireCondition(!videoId && (job.state === 'failed' || job.state === 'needs_input' || job.state === 'rendered'),
              'Job cannot be retried')
            requireCondition(
              stage === 'render' || job.state === 'rendered' || job.checkpoint?.renderVerified === true || workStage(job) === 'upload',
              'Upload requires a completed render',
            )
            checkpoint = stage === 'render' ? { stage } : { ...checkpoint, stage }
            delete checkpoint.reason
            state = 'queued'
            break
          }
        }
        approved = false
        if (checkpoint && Object.hasOwn(checkpoint, 'approvalRequested')) {
          checkpoint = { ...checkpoint }
          delete checkpoint.approvalRequested
        }
      }

      const updated = await client.query<Job>(
        `UPDATE e13_video_jobs
         SET state = $2, checkpoint = $3::jsonb, approved = $4, video_id = $5,
             lease_token = CASE WHEN $6::boolean THEN lease_token ELSE NULL END,
             lease_until = CASE
               WHEN NOT $6::boolean THEN NULL
               WHEN $8::boolean THEN clock_timestamp() + ${leaseDuration}
               ELSE lease_until
             END,
             updated_at = clock_timestamp()
         WHERE id = $1 AND (
           $7::uuid IS NULL OR
           (lease_token = $7::uuid AND lease_until > clock_timestamp())
         )
         RETURNING ${jobColumns}`,
        [id, state, checkpoint === null ? null : JSON.stringify(checkpoint),
          approved, videoId, keepLease, token, action === 'heartbeat'],
      )
      requireCondition(updated.rows[0], 'Lease has expired or changed')
      result = { job: preview(updated.rows[0]) }
      storedResult = result
    }

    await client.query(
      `INSERT INTO e13_video_commands (role, command_id, request_hash, result)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [role, commandId, requestHash, JSON.stringify(storedResult)],
    )
    await client.query('COMMIT')
    return result
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      discardConnection = true
      throw error
    }
    throw error
  } finally {
    client.release(discardConnection)
  }
}
