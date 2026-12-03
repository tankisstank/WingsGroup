'use strict';

import { createHash } from 'node:crypto';
import { open } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const API = 'https://www.googleapis.com/youtube/v3';
const UPLOAD = 'https://www.googleapis.com/upload/youtube/v3/videos';
const CHUNK_SIZE = 256 * 1024;
const REQUEST_TIMEOUT_MS = 30_000;
const PROCESSING_ATTEMPTS = 8;
const PROCESSING_INTERVAL_MS = 2_000;
const SESSION_HOSTS = new Set(['www.googleapis.com', 'youtube.googleapis.com']);

export class YouTubeAuthorizationError extends Error {
  constructor() {
    super('YouTube rejected the access token (HTTP 401). Refresh the worker token and retry the delivery step.');
  }
}

function requireString(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`${label} is required`);
  }
}

function apiUrl(resource, params) {
  return `${API}/${resource}?${new URLSearchParams(params)}`;
}

function sessionUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Invalid resumable session URL');
  }

  const uploadIds = url.searchParams.getAll('upload_id');
  if (
    url.protocol !== 'https:' ||
    !SESSION_HOSTS.has(url.host) ||
    url.username ||
    url.password ||
    url.hash ||
    url.pathname !== '/upload/youtube/v3/videos' ||
    uploadIds.length !== 1 ||
    !uploadIds[0]
  ) {
    throw new Error('Invalid resumable session URL');
  }

  return url.href;
}

async function discardBody(response) {
  try {
    await response.body?.cancel();
  } catch {
    // A closed response body needs no further cleanup.
  }
}

async function responseJson(response) {
  try {
    return await response.json();
  } catch {
    throw new Error('YouTube returned an unreadable response');
  }
}

async function readAt(handle, length, position) {
  const buffer = Buffer.alloc(length);
  let offset = 0;
  while (offset < length) {
    const result = await handle.read(buffer, offset, length - offset, position + offset);
    if (result.bytesRead === 0) {
      throw new Error('Upload file changed while it was being read');
    }
    offset += result.bytesRead;
  }
  return buffer;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function fingerprint(handle) {
  const stat = await handle.stat();
  if (!stat.isFile() || !Number.isSafeInteger(stat.size) || stat.size < 1) {
    throw new Error('Upload requires a nonempty regular file with a safe integer size');
  }

  const hash = createHash('sha256');
  const blocks = [];
  for (let position = 0; position < stat.size; position += CHUNK_SIZE) {
    const length = Math.min(CHUNK_SIZE, stat.size - position);
    const bytes = await readAt(handle, length, position);
    hash.update(bytes);
    blocks.push(sha256(bytes));
  }

  if ((await handle.stat()).size !== stat.size) {
    throw new Error('Upload file changed while it was being fingerprinted');
  }

  return { size: stat.size, digest: hash.digest('hex'), blocks };
}

async function verifiedChunk(handle, fingerprinted, start) {
  const end = start + Math.min(CHUNK_SIZE, fingerprinted.size - start);
  const parts = [];
  let blockStart = start - (start % CHUNK_SIZE);

  while (blockStart < end) {
    const length = Math.min(CHUNK_SIZE, fingerprinted.size - blockStart);
    const bytes = await readAt(handle, length, blockStart);
    if (sha256(bytes) !== fingerprinted.blocks[blockStart / CHUNK_SIZE]) {
      throw new Error('Upload file changed after it was fingerprinted');
    }

    const from = Math.max(start, blockStart) - blockStart;
    const to = Math.min(end, blockStart + length) - blockStart;
    parts.push(bytes.subarray(from, to));
    blockStart += length;
  }

  return Buffer.concat(parts, end - start);
}

function nextOffset(range, size) {
  if (range === null) {
    return 0;
  }

  const match = /^bytes=0-(\d+)$/.exec(range.trim());
  const last = match ? Number(match[1]) : NaN;
  if (!Number.isSafeInteger(last) || last < 0 || last >= size - 1) {
    throw new Error('YouTube returned an ambiguous resumable upload offset');
  }

  return last + 1;
}

function createYouTubeUploader({
  fetch: fetchImpl = (...args) => globalThis.fetch(...args),
  wait = sleep,
} = {}) {
  async function request(url, accessToken, options = {}) {
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${accessToken}`);

    let response;
    try {
      response = await fetchImpl(url, {
        ...options,
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new Error('YouTube request failed or timed out');
    }

    if (response.redirected || response.type === 'opaqueredirect') {
      await discardBody(response);
      throw new Error('Unexpected YouTube redirect');
    }

    if (response.status === 401) {
      await discardBody(response);
      throw new YouTubeAuthorizationError();
    }

    return response;
  }

  async function jsonRequest(url, accessToken, options) {
    const response = await request(url, accessToken, options);
    if (!response.ok) {
      await discardBody(response);
      throw new Error(`YouTube API request failed with HTTP ${response.status}`);
    }
    return responseJson(response);
  }

  async function verifyChannel(accessToken, channelId) {
    requireString(accessToken, 'accessToken');
    requireString(channelId, 'channelId');

    const result = await jsonRequest(
      apiUrl('channels', { part: 'id', mine: 'true', maxResults: '2' }),
      accessToken,
    );

    if (
      result?.items?.length !== 1 ||
      result.items[0]?.id !== channelId ||
      result.nextPageToken
    ) {
      throw new Error('The token does not resolve to the requested YouTube channel alone');
    }
  }

  function verifyOwner(video, videoId, channelId) {
    if (video?.id !== videoId || video.snippet?.channelId !== channelId) {
      throw new Error('YouTube video ownership could not be verified');
    }
    return video;
  }

  async function getVideo(videoId, accessToken, channelId, part) {
    const result = await jsonRequest(apiUrl('videos', { part, id: videoId }), accessToken);
    if (result?.items?.length !== 1) {
      throw new Error('YouTube video could not be found');
    }
    return verifyOwner(result.items[0], videoId, channelId);
  }

  async function pollPrivate(videoId, accessToken, channelId) {
    for (let attempt = 0; attempt < PROCESSING_ATTEMPTS; attempt += 1) {
      if (attempt > 0) {
        await wait(PROCESSING_INTERVAL_MS);
      }

      const video = await getVideo(
        videoId,
        accessToken,
        channelId,
        'snippet,status,processingDetails',
      );
      if (video.status?.privacyStatus !== 'private') {
        throw new Error('The uploaded video is no longer private');
      }

      const processing = video.processingDetails?.processingStatus;
      const upload = video.status.uploadStatus;
      if (
        ['failed', 'terminated'].includes(processing) ||
        ['deleted', 'failed', 'rejected'].includes(upload)
      ) {
        throw new Error('YouTube could not process the private upload');
      }
      if (processing === 'succeeded' || upload === 'processed') {
        return { videoId, privacyStatus: 'private', processingStatus: 'succeeded' };
      }
    }

    return { videoId, privacyStatus: 'private', processingStatus: 'pending' };
  }

  async function initiate(accessToken, title, description, size) {
    const params = new URLSearchParams({
      uploadType: 'resumable',
      part: 'snippet,status',
    });
    const response = await request(`${UPLOAD}?${params}`, accessToken, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Upload-Content-Type': 'application/octet-stream',
        'X-Upload-Content-Length': String(size),
      },
      body: JSON.stringify({
        snippet: { title, description, categoryId: '22' },
        status: { privacyStatus: 'private' },
      }),
    });

    await discardBody(response);
    if (!response.ok) {
      throw new Error(`YouTube could not initiate the upload (HTTP ${response.status})`);
    }
    return sessionUrl(response.headers.get('location'));
  }

  async function transfer(url, accessToken, headers, body, size) {
    const response = await request(url, accessToken, {
      method: 'PUT',
      headers,
      body,
    });

    if (response.status === 308) {
      await discardBody(response);
      if (response.headers.has('location')) {
        throw new Error('Unexpected redirect during resumable upload');
      }
      return { offset: nextOffset(response.headers.get('range'), size) };
    }

    if (response.status === 200 || response.status === 201) {
      return { video: await responseJson(response) };
    }

    await discardBody(response);
    if (response.status === 404 || response.status === 410) {
      throw new Error('The upload session is unavailable and completion is uncertain');
    }
    throw new Error(`YouTube resumable upload failed with HTTP ${response.status}`);
  }

  async function uploadPrivate({
    file,
    checkpoint,
    saveCheckpoint,
    accessToken,
    title,
    description = '',
    channelId,
  }) {
    requireString(title, 'title');
    if (typeof description !== 'string' || typeof saveCheckpoint !== 'function') {
      throw new TypeError('A string description and a saveCheckpoint function are required');
    }

    await verifyChannel(accessToken, channelId);

    const handle = await open(file, 'r');
    let videoId;
    try {
      const fingerprinted = await fingerprint(handle);
      const binding = {
        version: 1,
        channelId,
        sha256: fingerprinted.digest,
        size: fingerprinted.size,
        title,
        description,
      };
      const size = binding.size;
      let current;
      let progress = { offset: 0 };

      if (checkpoint == null) {
        current = {
          ...binding,
          sessionUrl: await initiate(accessToken, title, description, size),
        };
        await saveCheckpoint({ ...current });
      } else {
        for (const [key, value] of Object.entries(binding)) {
          if (checkpoint[key] !== value) {
            throw new Error('The checkpoint does not match the file or upload metadata');
          }
        }

        if (Object.hasOwn(checkpoint, 'videoId')) {
          requireString(checkpoint.videoId, 'checkpoint videoId');
          videoId = checkpoint.videoId;
        } else {
          current = { ...binding, sessionUrl: sessionUrl(checkpoint.sessionUrl) };
          progress = await transfer(current.sessionUrl, accessToken, {
            'Content-Length': '0',
            'Content-Range': `bytes */${size}`,
          }, undefined, size);
        }
      }

      if (!videoId) {
        while (!Object.hasOwn(progress, 'video')) {
          const start = progress.offset;
          const bytes = await verifiedChunk(handle, fingerprinted, start);
          const end = start + bytes.length - 1;

          progress = await transfer(current.sessionUrl, accessToken, {
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(bytes.length),
            'Content-Range': `bytes ${start}-${end}/${size}`,
          }, bytes, size);

          if (Object.hasOwn(progress, 'video')) {
            if (end !== size - 1) {
              throw new Error('YouTube reported completion before the final bytes were sent');
            }
          } else if (progress.offset <= start || progress.offset > end + 1) {
            throw new Error('YouTube returned an unexpected upload offset');
          }
        }

        const video = progress.video;
        requireString(video?.id, 'YouTube video ID');
        videoId = video.id;
        verifyOwner(video, videoId, channelId);
        if (video.status?.privacyStatus !== 'private') {
          throw new Error('YouTube did not confirm private upload visibility');
        }
        await saveCheckpoint({ ...binding, videoId });
      }
    } finally {
      await handle.close();
    }

    return pollPrivate(videoId, accessToken, channelId);
  }

  async function approveUnlisted({ videoId, accessToken, channelId }) {
    requireString(videoId, 'videoId');
    await verifyChannel(accessToken, channelId);

    const video = await getVideo(videoId, accessToken, channelId, 'snippet,status');
    const current = video.status;
    if (current?.privacyStatus === 'unlisted') {
      return { videoId, privacyStatus: 'unlisted' };
    }
    if (current?.privacyStatus !== 'private' || current.publishAt) {
      throw new Error('Only unscheduled private videos can be approved as unlisted');
    }

    const status = { privacyStatus: 'unlisted' };
    for (const key of [
      'license',
      'embeddable',
      'publicStatsViewable',
      'selfDeclaredMadeForKids',
      'containsSyntheticMedia',
    ]) {
      if (current[key] !== undefined) {
        status[key] = current[key];
      }
    }

    const updated = await jsonRequest(
      apiUrl('videos', { part: 'snippet,status' }).replace(
        'part=snippet%2Cstatus',
        'part=status',
      ),
      accessToken,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: videoId, status }),
      },
    );

    if (updated?.id !== videoId || updated.status?.privacyStatus !== 'unlisted') {
      throw new Error('YouTube did not confirm the visibility update');
    }

    const confirmed = await getVideo(videoId, accessToken, channelId, 'snippet,status');
    if (confirmed.status?.privacyStatus !== 'unlisted') {
      throw new Error('YouTube did not confirm unlisted visibility on the owned video');
    }
    return { videoId, privacyStatus: 'unlisted' };
  }

  return { uploadPrivate, approveUnlisted };
}

export { createYouTubeUploader };
export const { uploadPrivate, approveUnlisted } = createYouTubeUploader();
