#!/usr/bin/env node
'use strict';

import { createHash, randomUUID } from 'node:crypto';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';

const views = Object.freeze({
  queue: 'Hàng đợi',
  running: 'Đang chạy',
  needs_input: 'Cần xử lý',
  results: 'Kết quả',
  system: 'Hệ thống',
});

const jobFields = Object.freeze({
  jobId: 'Mã công việc',
  status: 'Trạng thái',
  stage: 'Giai đoạn',
  progress: 'Tiến độ',
  reason: 'Lý do',
  createdAt: 'Ngày tạo',
  updatedAt: 'Cập nhật',
  previewUrl: 'Liên kết xem trước',
  resultUrl: 'Liên kết kết quả',
});

const help = `Điều khiển công việc tạo video tour

node e13-tour-video/terminal/cli.mjs         Mở giao diện tương tác
node e13-tour-video/terminal/cli.mjs <lệnh>  Chạy một lệnh

queue | running | needs_input | results | system
list [chế_độ_xem]
seed <tourId>
pause-worker | resume-worker
detail <jobId>
preview <jobId>
pause <jobId>
resume <jobId>
cancel <jobId>
retry <jobId> <render|upload>
approve <jobId>

Tùy chọn chung: --command-id <mã> --reason "lý do"
Khi gửi lại cùng một lệnh, giữ nguyên mã lệnh và các tham số.
Trong giao diện tương tác, dùng help để xem trợ giúp và exit để thoát.

Biến môi trường: E13_CONTROLLER_URL, E13_OPERATOR_TOKEN
Yêu cầu Node.js 18 trở lên.`;

class OperatorError extends Error {}

function controller() {
  const rawUrl = process.env.E13_CONTROLLER_URL;
  const token = process.env.E13_OPERATOR_TOKEN;

  if (!rawUrl || !token || !/^[\x21-\x7e]+$/.test(token)) {
    throw new OperatorError('Cần đặt E13_CONTROLLER_URL và E13_OPERATOR_TOKEN hợp lệ.');
  }

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new OperatorError('E13_CONTROLLER_URL không phải URL hợp lệ.');
  }

  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const path = '/api/tour-video/control';
  const validProtocol = url.protocol === 'https:' || (url.protocol === 'http:' && loopback);

  if (
    !validProtocol || url.username || url.password || url.search || url.hash ||
    (url.pathname !== '/' && url.pathname !== path)
  ) {
    throw new OperatorError('Chỉ chấp nhận HTTPS hoặc HTTP loopback tại địa chỉ điều khiển.');
  }

  return { endpoint: new URL(path, url.origin), token };
}

function parseCommand(args, currentView) {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        'command-id': { type: 'string' },
        reason: { type: 'string' },
      },
    });
  } catch {
    throw new OperatorError('Tùy chọn không hợp lệ hoặc thiếu giá trị. Dùng help để xem cú pháp.');
  }

  const [name, ...parameters] = parsed.positionals;
  const commandId = parsed.values['command-id'] ?? randomUUID();
  const reason = parsed.values.reason;

  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(commandId)) {
    throw new OperatorError('Mã lệnh phải dài từ 1 đến 128 ký tự và chỉ dùng chữ, số, dấu chấm, gạch dưới, gạch ngang hoặc hai chấm.');
  }

  if (reason !== undefined && (
    !reason.trim() || reason.length > 1000 || /[\p{Cc}\p{Cf}]/u.test(reason)
  )) {
    throw new OperatorError('Lý do phải dài từ 1 đến 1.000 ký tự và không chứa ký tự điều khiển.');
  }

  const payload = { action: name, commandId };
  if (['pause-worker','resume-worker'].includes(name) && !parameters.length) return payload;
  if (reason !== undefined) {
    payload.reason = reason;
  }

  if (name === 'list' || Object.hasOwn(views, name)) {
    const namedView = name !== 'list';
    const view = namedView ? name : parameters[0] ?? currentView;

    if (!Object.hasOwn(views, view) || parameters.length > (namedView ? 0 : 1)) {
      throw new OperatorError('Cú pháp: list [queue|running|needs_input|results|system]');
    }

    payload.action = 'list';
    payload.view = view;
    return payload;
  }

  if (name === 'seed' && parameters.length === 1 && /^[1-9]\d{0,8}$/.test(parameters[0])) {
    return { ...payload, tourId: parameters[0] };
  }
  if (!['detail', 'preview', 'pause', 'resume', 'cancel', 'retry', 'approve'].includes(name)) {
    throw new OperatorError('Lệnh không hợp lệ. Dùng help để xem danh sách lệnh.');
  }

  const [jobId, stage] = parameters;
  if (
    parameters.length !== (name === 'retry' ? 2 : 1) ||
    !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(jobId ?? '') ||
    (name === 'retry' && !['render', 'upload'].includes(stage))
  ) {
    throw new OperatorError(
      name === 'retry' ? 'Cú pháp: retry <jobId> <render|upload>' : `Cú pháp: ${name} <jobId>`,
    );
  }

  payload.jobId = jobId;
  if (stage !== undefined) {
    payload.stage = stage;
  }

  return payload;
}

async function postControl(config, payload) {
  let response;
  try {
    response = await fetch(config.endpoint, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new OperatorError('Không nhận được phản hồi từ máy chủ điều khiển.');
  }

  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel().catch(() => {});
    throw new OperatorError('Máy chủ trả về chuyển hướng. Yêu cầu đã dừng.');
  }

  let result;
  try {
    if (!response.body || !/\bjson\b/i.test(response.headers.get('content-type') ?? '')) {
      await response.body?.cancel();
      throw new Error();
    }

    let bytes = 0;
    const chunks = [];

    for await (const chunk of response.body) {
      bytes += chunk.byteLength;
      if (bytes > 1024 * 1024) {
        throw new Error();
      }
      chunks.push(chunk);
    }

    result = JSON.parse(Buffer.concat(chunks, bytes).toString('utf8'));
  } catch {
    const message = response.ok ? 'Phản hồi JSON không hợp lệ.' : `Máy chủ trả về HTTP ${response.status}.`;
    throw new OperatorError(message);
  }

  if (!response.ok) {
    const reason = safeValue(result?.reason ?? result?.job?.reason, config.token, 300);
    throw new OperatorError(`Máy chủ trả về HTTP ${response.status}.${reason ? ` Lý do: ${reason}` : ''}`);
  }

  if (!Array.isArray(result?.jobs) && !isRecord(result?.job) && result?.job !== null) {
    throw new OperatorError('Phản hồi phải chứa danh sách jobs hoặc đối tượng job.');
  }

  return result;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function safeValue(value, token, limit = 160) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value !== 'string') {
    return '';
  }

  return value
    .replaceAll(token, '[ẩn]')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
    .trim()
    .slice(0, limit);
}

function safeLink(value, token) {
  if (typeof value !== 'string' || value.length > 2000 || value.includes(token)) {
    return '';
  }

  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) {
      return '';
    }
    if (url.origin === 'https://www.youtube.com' && url.pathname === '/watch' &&
        /^[A-Za-z0-9_-]{11}$/.test(url.searchParams.get('v') ?? '')) return url.href;
    return `${url.origin}${url.pathname}`;
  } catch {
    return '';
  }
}

function showResponse(result, payload, config) {
  if (payload.view) {
    console.log(views[payload.view]);
  }

  if (payload.view === 'system') {
    console.log(`Địa chỉ điều khiển: ${safeValue(config.endpoint.href, config.token, 500)}`);
    console.log('Kết nối: máy chủ đã trả lời');
    console.log(`Nhận job mới: ${result.system?.paused ? 'tạm dừng' : 'đang bật'}`);
    console.log(`Worker liên lạc gần nhất: ${result.system?.last_worker_poll ?? 'chưa có'}`);
  }

  const reason = safeValue(result.reason, config.token, 300);
  if (reason) {
    console.log(`Lý do: ${reason}`);
  }

  const jobs = Array.isArray(result.jobs) ? result.jobs : [result.job];
  if (!jobs.length) {
    console.log('Không có công việc.');
  }

  for (const job of jobs) {
    if (!isRecord(job)) {
      continue;
    }

    const lines = [];
    for (const [key, label] of Object.entries(jobFields)) {
      const raw = key === 'jobId' ? job.jobId ?? job.id : job[key];
      const value = key.endsWith('Url')
        ? safeLink(raw, config.token)
        : safeValue(raw, config.token, key === 'reason' ? 300 : 160);
      if (value) {
        lines.push(`${label}: ${value}`);
      }
    }

    console.log(lines.length ? lines.join('\n') : 'Công việc không có trường hiển thị.');
    console.log();
  }
}

function splitInput(line) {
  const words = [];
  let word = '';
  let quote = '';
  let started = false;

  for (const character of line) {
    if (quote) {
      if (character === quote) {
        quote = '';
      } else {
        word += character;
      }
    } else if (character === '"' || character === "'") {
      quote = character;
      started = true;
    } else if (/\s/u.test(character)) {
      if (started) {
        words.push(word);
        word = '';
        started = false;
      }
    } else {
      word += character;
      started = true;
    }
  }

  if (quote) {
    throw new OperatorError('Thiếu dấu đóng ngoặc kép hoặc ngoặc đơn.');
  }
  if (started) {
    words.push(word);
  }

  return words;
}

function showError(error) {
  const message = error instanceof OperatorError ? error.message : 'Đã xảy ra lỗi khi chạy lệnh.';
  console.error(`Lỗi: ${message}`);
}

async function execute(args, view, config) {
  const payload = parseCommand(args, view);
  console.log(`Mã lệnh: ${safeValue(payload.commandId, config.token)}`);

  const result = await postControl(config, payload);
  showResponse(result, payload, config);
  if (payload.action === 'preview' && process.env.E13_WORK_DIR && /^[0-9a-f]{64}$/.test(result.job?.digest)) {
    const hash = value => createHash('sha256').update(String(value)).digest('hex');
    const file = path.resolve(process.env.E13_WORK_DIR, `${hash(result.job.digest)}-${hash(result.job.id)}`, 'tour.mp4');
    try {
      await access(file);
      console.log(`MP4 nội bộ: ${file}`);
    } catch {
      console.log('Máy này chưa có MP4 cho phiên bản đã chọn.');
    }
  }
  return payload.view ?? view;
}

async function runTui(config) {
  const input = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: Boolean(process.stdin.isTTY && process.stdout.isTTY),
  });

  let view = 'queue';
  input.on('SIGINT', () => input.close());
  console.log('Nhập queue, running, needs_input, results hoặc system để đổi chế độ xem. Dùng help để xem các lệnh.');
  function prompt() {
    if (process.stdin.isTTY && process.stdout.isTTY && !input.closed) {
      input.setPrompt(`[${views[view]}] > `);
      input.prompt();
    }
  }
  prompt();

  try {
    for await (const line of input) {
      try {
        const args = splitInput(line);
        if (args.length === 1 && args[0] === 'exit') {
          break;
        }
        if (args.length === 1 && ['help', '--help', '-h'].includes(args[0])) {
          console.log(help);
        } else if (args.length) {
          view = await execute(args, view, config);
        }
      } catch (error) {
        showError(error);
      }

      prompt();
    }
  } finally {
    input.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && ['help', '--help', '-h'].includes(args[0])) {
    console.log(help);
    return;
  }

  const config = controller();
  if (args.length) {
    await execute(args, 'queue', config);
  } else {
    await runTui(config);
  }
}

main().catch((error) => {
  showError(error);
  process.exitCode = 1;
});
