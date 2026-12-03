import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createYouTubeUploader, YouTubeAuthorizationError } from './youtube.mjs';

test('lost final reply resumes the same private upload and approval verifies the owning channel', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'e13-youtube-test-'));
  const file = path.join(directory, 'fixture.mp4');
  const channelId = 'fixture-owner';
  const videoId = 'TESTvideo01';
  let privacyStatus = 'private';
  let sessions = 0;
  let checkpoint;
  const video = () => ({ id: videoId, snippet: {channelId}, status: {privacyStatus, uploadStatus:'processed'},
    processingDetails:{processingStatus:'succeeded'} });
  const api = createYouTubeUploader({
    wait: async () => {},
    fetch: async (address, options) => {
      const url = new URL(address);
      const headers = new Headers(options.headers);
      if (headers.get('Authorization') === 'Bearer expired-fixture') {
        assert.ok(url.pathname.endsWith('/channels'));
        return new Response(null, { status: 401 });
      }
      assert.equal(headers.get('Authorization'),'Bearer test-only');
      if (url.pathname.endsWith('/channels')) return Response.json({items:[{id:channelId}]});
      if (options.method === 'POST') {
        sessions++;
        assert.equal(JSON.parse(options.body).status.privacyStatus,'private');
        return new Response(null,{headers:{location:'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=fixture'}});
      }
      if (url.searchParams.has('upload_id')) {
        assert.ok(checkpoint?.sessionUrl);
        if (headers.get('content-range') === 'bytes */4') return Response.json(video());
        throw new Error('Connection lost after acceptance');
      }
      if (options.method === 'PUT') {
        privacyStatus = JSON.parse(options.body).status.privacyStatus;
        return Response.json(video());
      }
      return Response.json({items:[video()]});
    },
  });
  const options = {file,channelId,title:'Fixture',accessToken:'test-only',saveCheckpoint:async value => { checkpoint=value; }};
  try {
    await writeFile(file, Buffer.from([1,2,3,4]));
    await assert.rejects(api.uploadPrivate(options),/failed or timed out/);
    const savedSession = structuredClone(checkpoint);
    await assert.rejects(
      api.uploadPrivate({ ...options, checkpoint, accessToken: 'expired-fixture' }),
      { constructor: YouTubeAuthorizationError, message: /HTTP 401.*Refresh.*retry/ },
    );
    assert.deepEqual(checkpoint, savedSession);
    const result = await api.uploadPrivate({...options,checkpoint});
    assert.equal(result.processingStatus,'succeeded');
    assert.equal(privacyStatus,'private');
    assert.equal(sessions,1);
    await assert.rejects(api.approveUnlisted({...options,videoId,channelId:'wrong'}),/requested YouTube channel/);
    await api.approveUnlisted({...options,videoId});
    assert.equal(privacyStatus,'unlisted');
  } finally {
    await rm(directory,{recursive:true,force:true});
  }
});
