import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { controlVideo } from '@/tourVideo/controller'

const target = process.env.E13_TEST_DATABASE_URL

describe.skipIf(!target)('E13 local PostgreSQL pilot', () => {
  it('enqueues on the edit transaction, rolls back, fences leases and separates approval', async () => {
    const url = new URL(target!)
    expect(url.hostname).toBe('127.0.0.1')
    expect(url.pathname).toBe('/e13_test')
    expect(url.port).toMatch(/^\d+$/)
    expect(url.search).toBe('')
    process.env.DATABASE_URL = url.href
    process.env.PAYLOAD_DB_PUSH = 'true'
    process.env.E13_VIDEO_ENABLED = '1'
    process.env.PAYLOAD_SECRET = 'e13-disposable-local-fixture'
    const { BasePayload, createLocalReq } = await import('payload')
    const { postgresAdapter } = await import('@payloadcms/db-postgres')
    const schemaName = 'e13_' + randomUUID().replaceAll('-', '')
    const config = await (await import('@payload-config')).default
    const payload = new BasePayload()
    await payload.init({config: {
      ...config, onInit: async () => {}, typescript: { ...config.typescript, autoGenerate: false },
      db: { ...postgresAdapter({ schemaName, push:true, disableCreateDatabase:true,
        pool: {connectionString: url.href, options: `-c search_path=${schemaName},public`},
      }), name:'postgres', allowIDOnCreate:false },
      admin: { ...config.admin, importMap: { ...config.admin.importMap, autoGenerate: false } },
    }})
    const db = payload.db as unknown as PostgresAdapter
    const context = {disableRevalidate: true}
    const mutation = (role: 'operator'|'approver'|'worker', action: string, fields = {}) =>
      controlVideo(db.pool, role, {action, commandId: randomUUID(), ...fields})
    try {
      const migration = await import('@/migrations/20261130_120000_tour_video')
      await migration.up({ db: db.drizzle } as Parameters<typeof migration.up>[0])
      await migration.down({ db: db.drizzle } as Parameters<typeof migration.down>[0])
      await migration.up({ db: db.drizzle } as Parameters<typeof migration.up>[0])
      const admin = await payload.create({collection:'users', data:{
        email: 'local-e13@example.invalid', password: randomUUID(), role:'super-admin',
      }})
      const request = () => createLocalReq({user:admin, locale:'vi', context},payload)
      const site = await payload.create({collection: 'sites', context, req:await request(), data: {
        name: 'WingsGo pilot', code: 'wings-go', primaryDomain: 'e13.example.invalid',
        defaultLocale: 'vi', supportedLocales: ['vi'], isActive: true,
      }})
      const day = { dayNumber: 1, title: 'Busan', summary: 'Travel from Seoul to Busan by train.' }
      const tour = await payload.create({collection: 'tour-products', req:await request(), context, locale: 'vi', draft: true, data: {
        title: 'E13 local', slug: 'e13-local', site: site.id, market: 'vietnam',
        durationDays: 1, durationNights: 0, summary: 'Fixture', itineraryDays: [day], _status: 'draft',
      }})
      const jobs = async () => (await db.pool.query('SELECT id,state,digest FROM e13_video_jobs ORDER BY id')).rows
      const before = await jobs()
      expect(before).toHaveLength(1)
      const {POST} = await import('@/app/(payload)/api/tour-video/control/route')
      expect((await POST(new Request('http://localhost/api/tour-video/control',{method:'POST'}))).status).toBe(401)
      const update = async (summary: string) => payload.update({collection: 'tour-products', id: tour.id, req:await request(),
        locale: 'vi', draft: true, context, data: {itineraryDays: [{...day, summary}]}})
      const hooks = payload.collections['tour-products'].config.hooks
      const original = hooks.afterChange
      hooks.afterChange = [...original, () => { throw new Error('forced rollback after E13') }]
      try {
        await expect(update('Changed after rollback')).rejects.toThrow('forced rollback')
      } finally {
        hooks.afterChange = original
      }
      expect(await jobs()).toEqual(before)
      const leaseToken = randomUUID()
      const claim = {action:'claim', commandId:randomUUID(), leaseToken}
      const first = await controlVideo(db.pool, 'worker', claim)
      expect(await controlVideo(db.pool, 'worker', claim)).toEqual(first)
      expect(await mutation('worker','claim',{leaseToken:randomUUID()})).toEqual({job:null})
      await update(day.summary)
      expect(await jobs()).toEqual(before.map(row => ({...row,state:'running'})))
      await payload.update({collection:'tour-products',id:tour.id,req:await request(),locale:'vi',context,
        draft:true,data:{priceFrom:24500000}})
      expect((await jobs()).length).toBe(before.length)
      const departure = await payload.create({collection:'tour-departures',context,req:await request(),draft:true,
        data:{site:site.id,tourProduct:tour.id,departureDate:'2027-01-04',currency:'VND',
          priceFrom:24000000,availabilityStatus:'open',departureCity:'Hà Nội'}})
      await payload.update({collection:'tour-departures',id:departure.id,context,req:await request(),draft:true,
        data:{departureDate:'2027-02-05',priceFrom:23000000,availabilityStatus:'sold-out'}})
      expect((await jobs()).length).toBe(before.length)
      await update('Travel from Busan to Seoul by train.')
      expect((await jobs()).map(row => row.state)).toEqual(['superseded','queued'])
      await expect(mutation('worker','complete',{jobId:before[0].id, leaseToken})).rejects.toThrow('terminal')
      const tokens = [randomUUID(),randomUUID()]
      const claims = await Promise.all(tokens.map(token => mutation('worker','claim',{leaseToken:token})))
      expect(claims.filter(result => 'job' in result && result.job)).toHaveLength(1)
      const jobId = (await jobs())[1].id
      const fields = {jobId, leaseToken:tokens[claims.findIndex(result => 'job' in result && result.job)]}
      await mutation('worker','fail',{...fields,state:'needs_input',reason:'Ambiguous Gyeongju stop'})
      await expect(mutation('operator','approve',{jobId})).rejects.toThrow('forbidden')
      await expect(mutation('approver','approve',{jobId})).rejects.toThrow('eligible')
      expect((await jobs())[1].state).toBe('needs_input')
      await mutation('operator','retry',{jobId,stage:'render'})
      const retried = await controlVideo(db.pool,'operator',{action:'detail',jobId})
      expect(retried).toMatchObject({job:{state:'queued',reason:'Waiting for a worker'}})
      await mutation('operator','pause',{jobId})
      expect((await db.pool.query('SELECT count(*)::int AS total FROM payload_jobs')).rows[0].total).toBe(0)
      const { seedVideo } = await import('@/tourVideo/seed')
      const seed = {tourId:tour.id,commandId:randomUUID()}
      const seeded = await seedVideo(payload,seed)
      expect(await seedVideo(payload,seed)).toEqual(seeded)
      expect((await jobs()).length).toBe(2)
      const published = await db.pool.query(`
        INSERT INTO e13_video_jobs(scope,identity,digest,snapshot,state,video_id)
        VALUES ($1,$2,$3,$4,'private_pending_approval','TESTvideo01') RETURNING id`,
        ['approval-fixture',JSON.stringify([String(site.id),'999','vi','published','base']),'a'.repeat(64),{visibility:'published'}])
      vi.doMock('@/utilities/siteContext',() => ({getCurrentSite:async () => site}))
      vi.doMock('payload',async importOriginal => ({...await importOriginal<typeof import('payload')>(),getPayload:async () => payload}))
      const {GET} = await import('@/app/(payload)/api/tour-video/playback/route')
      const playback = async (digest='a'.repeat(64)) => (await GET(
        new Request('http://localhost/api/tour-video/playback?tour=999&variant=base&digest=' + digest))).json()
      expect(await playback()).toEqual({videoId:null})
      const pubId = published.rows[0].id
      const approve = {action:'approve',jobId:pubId,commandId:randomUUID()}
      expect(await controlVideo(db.pool,'approver',approve)).toEqual(await controlVideo(db.pool,'approver',approve))
      await expect(controlVideo(db.pool,'approver',{...approve,jobId})).rejects.toThrow('different body')
      const release = {jobId:pubId,leaseToken:randomUUID()}
      await mutation('worker','claim',{leaseToken:release.leaseToken})
      await expect(mutation('worker','complete',{...release,videoId:'wrong'})).rejects.toThrow('does not match')
      await mutation('worker','complete',{...release,videoId:'TESTvideo01'})
      expect((await db.pool.query('SELECT approved,state FROM e13_video_jobs WHERE id=$1',[pubId])).rows)
        .toEqual([{approved:true,state:'ready'}])
      expect(await playback()).toEqual({videoId:'TESTvideo01'})
      expect(await playback('b'.repeat(64))).toEqual({videoId:null})
      await db.pool.query("UPDATE e13_video_jobs SET state='superseded',approved=false WHERE id=$1",[pubId])
      expect(await playback()).toEqual({videoId:null})
      const lane = await mutation('operator','pause-worker')
      expect(lane).toEqual({job:null})
      await mutation('operator','resume-worker')
      if (process.env.E13_TEST_LIVE_WORKER === '1') {
        await update('Travel from Seoul to Busan by train.')
        const {exerciseWorker} = await import('../helpers/e13WorkerSmoke')
        await exerciseWorker(db.pool)
      }
      const variant = await payload.create({collection:'departure-variants',req:await request(),locale:'vi',context,
        data:{site:site.id,tourProduct:tour.id,variantKey:'rail',label:'Rail',status:'active',displayPriority:0,
          itineraryDayOverrides:[{dayNumber:1,summary:'Travel from Kyoto to Tokyo by train.'}]}})
      const desired = async () => (await db.pool.query("SELECT identity,snapshot FROM e13_video_jobs WHERE state <> 'superseded'")).rows
      const current = await desired()
      expect(current).toHaveLength(1)
      expect(JSON.parse(current[0].identity).at(-1)).toBe(String(variant.id))
      expect(current[0].snapshot.itinerary).toContain('Kyoto to Tokyo')
      await payload.delete({collection:'departure-variants',id:variant.id,req:await request(),context})
      expect(JSON.parse((await desired())[0].identity).at(-1)).toBe('base')
      await payload.delete({collection:'tour-products',id:tour.id,req:await request(),context})
      expect(await desired()).toEqual([])
    } finally {
      vi.doUnmock('payload')
      vi.doUnmock('@/utilities/siteContext')
      await payload.destroy()
    }
  },180_000)
})
