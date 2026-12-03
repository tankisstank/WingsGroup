import { createHash } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload } from 'payload'
import { VideoControlError } from './controller'
import { reconcileTour } from './queue'

export async function seedVideo(payload: Payload, body: Record<string, unknown>) {
  const tour = String(body.tourId ?? '')
  const command = body.commandId
  if (!/^[1-9]\d{0,8}$/.test(tour) || typeof command !== 'string' || !/^[\w.:-]{1,128}$/.test(command)) {
    throw new VideoControlError(400, 'Expected one tour ID and command ID')
  }
  const req = await createLocalReq({locale:'vi'},payload)
  const transaction = await payload.db.beginTransaction()
  if (!transaction) throw new VideoControlError(503, 'PostgreSQL transaction unavailable')
  req.transactionID = transaction
  try {
    const db = payload.db.sessions?.[transaction]?.db as Parameters<typeof payload.db.execute>[0]['db']
    if (!db) throw new VideoControlError(503, 'Transaction unavailable')
    const execute = (statement: ReturnType<typeof sql>) => payload.db.execute({ db, sql:statement })
    const requestHash = createHash('sha256').update('seed:' + tour).digest('hex')
    await execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${JSON.stringify(['e13_video_commands','operator',command])},0))`)
    const receipt = await execute(sql`SELECT request_hash,result FROM e13_video_commands
      WHERE role='operator' AND command_id=${command}`)
    const previous = receipt.rows[0] as {request_hash:string;result:unknown} | undefined
    if (previous) {
      if (previous.request_hash !== requestHash) throw new VideoControlError(409,'Command ID already used')
      await payload.db.commitTransaction(transaction)
      return previous.result
    }
    const sites = await payload.find({collection:'sites',req,limit:1,depth:0,where:{code:{equals:'wings-go'}}})
    const site = sites.docs[0]?.id
    if (!site) throw new VideoControlError(404,'Pilot site unavailable')
    const found = await payload.find({collection:'tour-products',req,draft:true,depth:0,limit:1,
      where:{and:[{id:{equals:tour}},{site:{equals:site}}]}})
    if (!found.docs[0]) throw new VideoControlError(404,'Pilot tour unavailable')
    await reconcileTour(req,String(site),tour)
    const scopes = ['draft','published'].map(status => JSON.stringify([String(site),tour,'vi',status]))
    const selected = await execute(sql`SELECT id::text,state AS status FROM e13_video_jobs
      WHERE scope IN (${scopes[0]},${scopes[1]}) AND state <> 'superseded' ORDER BY id`)
    const result = {jobs:selected.rows}
    await execute(sql`INSERT INTO e13_video_commands(role,command_id,request_hash,result)
      VALUES ('operator',${command},${requestHash},${JSON.stringify(result)}::jsonb)`)
    await payload.db.commitTransaction(transaction)
    return result
  } catch (error) {
    await payload.db.rollbackTransaction(transaction)
    throw error
  }
}
