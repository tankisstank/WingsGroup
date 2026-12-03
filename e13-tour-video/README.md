# WingsGo tour video pilot

The Vietnamese WingsGo pilot runs on PostgreSQL and one Windows render worker. The CMS computes a draft and published snapshot from the itinerary selected by the page. The identity includes the site, product, locale, visibility and winning variant. Changes to prices and departure dates do not enter the snapshot. A superseding edit invalidates the previous lease and serving reference in the same transaction. The separate controller handles worker, operator and approver commands.

## Local operation

Run the Payload PostgreSQL migrations through the app's normal migration entry point before enabling `E13_VIDEO_ENABLED=1`. Leave the switch unset on production. The API expects independent, randomly generated bearer secrets of at least 32 characters in `E13_WORKER_TOKEN`, `E13_OPERATOR_TOKEN` and `E13_APPROVER_TOKEN`. Set only the token appropriate to the Windows worker or operator. Use the approver credential as the terminal's operator token only for an authorized approval session.

On the Windows worker, install dependencies in `reference-v5` using `bun install --frozen-lockfile`. Make PowerShell 7, Bun, Node, FFmpeg and FFprobe available to its service account.

| Worker setting | Value |
| --- | --- |
| `E13_CONTROLLER_URL` | HTTPS origin of the intended controller. Local tests accept HTTP on loopback. |
| `E13_WORK_DIR` | Private NTFS directory writable by the service account and readable by authorized operators. Keep it outside all public media roots. |
| `E13_CODEX_BIN` | Absolute path to the native Codex CLI executable. |
| `E13_CODEX_HOME` | Dedicated worker account's Codex authentication directory. The extractor starts with an isolated config, working directory and environment. |
| `E13_CODEX_MODEL` | Explicit model authorized for the worker. The local fixture run used `gpt-6.2-astra`. |
| `E13_GEONAMES_FILE` | Absolute path to `manifest/pilot-cities.tsv` or a reviewed replacement. |
| `E13_CACHE_DIR` | Optional private directory for validated extraction evidence, keyed by source, model, schema, CLI version, gazetteer and extractor source. |
| `E13_MEDIA_CATALOG` | Optional local JSON object keyed by canonical destination name. An entry requires a local template image filename, credit and explicit `approvedForVideo: true`. |

From the repository root:

```powershell
node e13-tour-video/worker/run.mjs --once
node e13-tour-video/worker/run.mjs
node e13-tour-video/terminal/cli.mjs
node e13-tour-video/terminal/cli.mjs seed 123
node e13-tour-video/terminal/cli.mjs preview 456
node e13-tour-video/terminal/cli.mjs retry 456 upload --command-id operator-retry-456-1
```

`seed` takes a tour ID. Other job commands take a video job ID. An operator can open the private MP4 path printed by `preview` on a machine with access to the worker directory. A paused worker lane stops new claims. Canceling a job revokes its lease. The worker checks the lease while subprocesses run and again before reporting a result. Opening and closing the terminal leaves the worker independent.

## Delivery and retention

Leave `E13_YOUTUBE_TOKEN` and `E13_YOUTUBE_CHANNEL` unset during local acceptance. A verified render stays internal. When authorized, the worker checks the token's channel and uploads a published snapshot privately. Keep the resumable-upload receipt on the same persistent volume. If that volume is lost after upload starts, reconcile the existing session and video before another attempt. The approver requests release only after processing. The guest player resolves an approved, ready ID for the exact identity and digest each time the page opens.

Proposed pilot retention is seven days for superseded draft previews. Keep the current MP4, manifest, job and upload receipts while a job is serving, retryable or awaiting reconciliation. An operator owns expiry review. The pilot performs no automatic media or YouTube deletion. Confirm retention with the staging operator before activation.

## Reproduce acceptance

```powershell
node --test e13-tour-video/manifest/validate.test.mjs e13-tour-video/delivery/youtube.test.mjs
cd app
pnpm exec vitest run --config vitest.config.mts tests/int/e13TourVideo.pg.spec.ts
```

Supply `E13_TEST_DATABASE_URL` pointing to a disposable PostgreSQL database named `e13_test` on an explicit 127.0.0.1 port. The test creates a fresh schema. Set `E13_TEST_LIVE_WORKER=1` and the extractor variables to exercise the Windows worker, real model call, renderer, FFmpeg and terminal over loopback HTTP. The collector `measure-render.ps1` records elapsed time, sampled process-tree working set, output bytes, frame count and a checksum after full decode.
