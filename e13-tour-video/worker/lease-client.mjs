import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

const MAX_ATTEMPTS = 3;
const ATTEMPT_TIMEOUT_MS = 5_000;
const RETRY_DELAY_MS = 200;

class WorkerClientError extends Error {
  constructor(message, status = null) {
    super(message);
    this.name = 'WorkerClientError';
    this.status = status;
  }
}

function controlEndpoint(url) {
  if (
    typeof url !== 'string' ||
    !/^https?:\/\/[^/?#\\\s]+(?:\/|$)/i.test(url) ||
    /[?#\\\s]/u.test(url) ||
    /^https?:\/\/[^/]*@/i.test(url)
  ) {
    throw new WorkerClientError('Invalid worker URL');
  }

  let base;
  try {
    base = new URL(url);
  } catch {
    throw new WorkerClientError('Invalid worker URL');
  }

  const isLoopback =
    base.hostname === 'localhost' ||
    base.hostname === '[::1]' ||
    /^127(?:\.\d{1,3}){3}$/.test(base.hostname);

  if (
    base.username ||
    base.password ||
    !(base.protocol === 'https:' || (base.protocol === 'http:' && isLoopback))
  ) {
    throw new WorkerClientError('Invalid worker URL');
  }

  return new URL('/api/tour-video/control', base).href;
}

async function sendAttempt(fetchImpl, endpoint, headers, body) {
  const controller = new AbortController();
  let status = null;
  let timer;

  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => {
      resolve({
        error: new WorkerClientError('Worker request timed out', status),
        retry: true,
      });
      controller.abort();
    }, ATTEMPT_TIMEOUT_MS);
  });

  const request = async () => {
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: 'POST',
        headers,
        body,
        redirect: 'manual',
        signal: controller.signal,
      });
      status = response.status;
    } catch {
      return {
        error: new WorkerClientError('Worker network request failed'),
        retry: true,
      };
    }

    if (!response.ok || response.redirected) {
      controller.abort();
      return {
        error: new WorkerClientError('Worker command failed', status),
        retry: !response.redirected &&
          (status === 429 || (status >= 500 && status <= 599)),
      };
    }

    if (status === 204 || status === 205) {
      return { value: undefined };
    }

    let responseBody;
    try {
      responseBody = await response.text();
    } catch {
      return {
        error: new WorkerClientError('Worker response could not be read', status),
        retry: true,
      };
    }

    try {
      return { value: JSON.parse(responseBody) };
    } catch {
      return {
        error: new WorkerClientError('Worker returned invalid JSON', status),
        retry: false,
      };
    }
  };

  try {
    return await Promise.race([request(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export function createWorkerClient({ url, token, fetchImpl = fetch }) {
  const endpoint = controlEndpoint(url);

  if (typeof token !== 'string' || !/^[A-Za-z0-9._~+/-]+=*$/.test(token)) {
    throw new WorkerClientError('Invalid worker bearer token');
  }

  if (typeof fetchImpl !== 'function') {
    throw new WorkerClientError('Invalid worker fetch implementation');
  }

  const headers = {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  };

  return async function command(action, fields = {}, commandId = randomUUID()) {
    if (
      typeof action !== 'string' ||
      !action.trim() ||
      typeof commandId !== 'string' ||
      !commandId.trim()
    ) {
      throw new WorkerClientError('Invalid worker action or command ID');
    }

    let body;
    try {
      body = JSON.stringify({ ...fields, action, commandId });
    } catch {
      throw new WorkerClientError('Worker command could not be encoded');
    }

    for (let attempt = 1; ; attempt += 1) {
      const result = await sendAttempt(fetchImpl, endpoint, headers, body);

      if (!result.error) {
        return result.value;
      }

      if (!result.retry || attempt === MAX_ATTEMPTS) {
        throw result.error;
      }

      await sleep(RETRY_DELAY_MS * 2 ** (attempt - 1));
    }
  };
}