# Failed activation diagnostic audit — 2026-11-09b

## Verdict

**NO-GO for another production activation. Conditional GO for one isolated restored-database diagnostic.** The wrapper failed at `2026-11-09T16:15:58Z`; automatic rollback was verified, production `8054` remained healthy, and pointers were restored. Do not retry production.

## Evidence and factual binding

- The failed route was Seoul: `/tour/ha-noi-seoul-nami-everland-thu-vien-sach-hai-tao-7c`. Home and group returned HTTP 200; active verification then received HTTP 503 for that tour. Turkey is a separate new-content risk and was not the failed route.
- The existing paired clone used the same immutable app image and isolated restore database. After the guarded restart, readiness/home/group were 200 and all five Seoul requests were 200. DML counters were unchanged (`167641|1553|31` before and after); the database read-only setting was restored; production identity and pointers were unchanged. This does not reproduce the failure and does not prove live-content parity.
- The proposed new diagnostic database is `wingstravel_restore_aa4be70e_diag_20261109`, on the inspected isolated PostgreSQL target `3eb...`, using the encrypted Nov 9 backup SHA-256 `40e5701d741d0cfec57abe60dfc2ce8811ce9d9cc23a7a4afbf86ef361153785` (228 pages, 150 tours).

## Source safety review

- The public proxy gives the internal tour resolver a 1,000 ms transport timeout. The resolver has a 750 ms deadline, uses a PostgreSQL repeatable-read read-only transaction, and applies the remaining time as statement and idle transaction timeouts. A resolver or pool failure can therefore become HTTP 503; production evidence does not establish cold-start causality.
- With `PAYLOAD_DB_PUSH=false`, the Postgres configuration does not auto-run migrations. SQLite repair is gated to non-Postgres URLs. Payload jobs are externally triggered and can update or delete lead records, so jobs, forms, seed, preview, and migration endpoints must be excluded.

## Findings and dispositions

### P1 — New database isolation and read-only enforcement are mandatory

Under the deployment lock, inspect the PostgreSQL container ID/network, database identity, and app role settings. Snapshot `pg_db_role_setting` and the database's existing `default_transaction_read_only`. Restore the backup only into the named new database through the pinned operations image and read-only age key. On that scratch database, set `ALTER DATABASE wingstravel_restore_aa4be70e_diag_20261109 SET default_transaction_read_only=on`; verify a new app connection reports `SHOW default_transaction_read_only = on`, and reject the run if the app role can override it. In `finally`, restore the exact previous setting (`RESET` if absent), verify it, and retain zero-DML evidence. This is sufficient for the owned scratch database when the clone role is non-superuser/read-only; it does not authorize production changes.

### P2 — Reproduction must preserve the production request order and boundaries

Start Docker-log capture before the first frontend request. Run one transient copy of the same pinned app image with copied clone environment but `DATABASE_URL` pointing only to the new database, a unique diagnostic Redis prefix, `PAYLOAD_DB_PUSH=false`, memory capped at 1 GiB, media mounted read-only, loopback `127.0.0.1:3210`, and only `wt-dc1-drill-20261106` (no egress or production network). Replay readiness → home/group → Seoul → Turkey. Record UTC timings, status, request IDs, response bytes, sanitized tour errors, container OOM/restart state, and DML counters before and after all GETs. A first-tour-before-readiness sample is optional and must be labeled separately.

### P3 — Diagnostic results are not activation evidence

Preserve the backup hash, restore logs, full sanitized request transcript, Docker log hash, DB setting snapshot/restoration, DML comparison, and before/after production identity checks. If any isolation, read-only, logging, readiness dependency, or cleanup check fails, mark the run inconclusive. Do not alter resolver budgets, retry production, delete markers, or use global cleanup.

## Minimal execution plan — conditional GO

1. Check free space and the inspected allowlist; require the scratch restore to remain above the 5 GiB floor. Do not touch the production database, pinned R2 clone, or production network.
2. Restore the encrypted Nov 9 backup with the pinned operations image into only `wingstravel_restore_aa4be70e_diag_20261109`; verify archive SHA, target DB identity, isolated network, and restored counts.
3. Apply and verify database read-only state, capture baseline DML counters, and confirm no job trigger targets the diagnostic port.
4. Start logs, launch only the transient same-image app container with the stated 1 GiB/3210/media-RO/network limits, and run the request matrix.
5. Verify DML counters are identical, the clone is not OOM-killed or restarted, and production/pinned-clone identities are unchanged. Fsync one exclusive result artifact before cleanup.
6. Under the lock, remove only the exact diagnostic container and new diagnostic database after evidence is verified, restore the database setting if still present, and confirm capacity returns. Any cleanup mismatch blocks further release work.

No source build, production retry, SSH, marker deletion, or activation was performed.

## Final review of fresh-snapshot modules

**Historical review; the four findings below were resolved before the final C/D execution.** The runner pins the app/operations image IDs, backup SHA, isolated PostgreSQL container and network, new database OID, non-superuser `SELECT`-only role, `default_transaction_read_only`, memory/port/media limits, DML comparison, production identity check, labelled owned containers, zero-session database drop, and disk floor. The restore helper exits nonzero on restore failure and receives read-only backup/key mounts.

1. `restore-diagnostic-20261109c.mjs` sets `DATABASE_URL=postgresql://postgres:5432/wingstravel` while also enabling `ALLOW_REMOTE_RESTORE_DRILL=true`. Make that source URL an isolated target or a non-routable sentinel, or add an explicit assertion that the restore helper cannot resolve or connect to a production source. `RESTORE_DATABASE_URL` must remain the only writable target and must match the new database exactly.
2. The runner writes all copied secrets and the generated diagnostic password to `fresh-diagnostic-20261109c/app.env` and leaves that file after cleanup. Remove that owned temporary file after the app container is removed, retaining only sanitized evidence and hashes. Do not remove the result artifact before it is fsynced.
3. Before starting the app, verify the `restore-db` alias and the isolated network endpoint allowlist. The copied Redis/SMTP endpoints are not rewritten; require them to resolve only to approved isolated services or classify readiness failure as inconclusive. Never allow a production Redis/SMTP endpoint through the no-egress boundary.
4. Add post-start assertions for the app's effective target `DATABASE_URL`, loopback `127.0.0.1:3210`, media mount destination and read-only flag, and recheck the untouched paired R2 clone identity/restart count before cleanup. Hash or fsync the restore log before preserving the final diagnostic result.

## Fresh C and next disposition

All four module fixes were implemented in the final C runner/helper set. The helper self-tests passed, including the public-port rejection. C exited 1 before the tour series because the host probe to `127.0.0.1:3210` returned a `URLError`; the protected startup log showed Next ready at 0 ms and listening on `0.0.0.0:3000`. The isolated network was internal and the app was healthy inside it, so C provides **no tour 503 conclusion**. Its two owned containers, new database OID `87131`, role, and secret env file were removed under lock; free space was `6,522,257,408` bytes and production was unchanged.

**Conditional GO for D only:** reuse the same pinned image, restored snapshot, read-only role, isolated network/DNS/media guards, and port `3210` assertions. Execute the five allowed GET paths from inside the exact owned app container with Node `http.request` to `127.0.0.1:3000`, setting the production `Host` header (`wingsgo.vn` or `wingsgroup.vn`): readiness, home, group, Seoul, and Turkey. This removes the host published-port dependency while preserving the production-origin routing path. Do not run arbitrary route scripts. After the tour series, record the host `3210` probe type and errno separately for network diagnosis; do not use it as tour evidence. Retain DML, logs, startup, and cleanup checks, and perform no production retry.

## D result and parity findings

D completed with exit `0`: the restored 228-page snapshot, isolated read-only role, Seoul samples, and Turkey samples all returned HTTP 200; DML was unchanged; cleanup completed; production was unchanged. The first readiness probe was `ECONNREFUSED`, followed by HTTP 200 with `status=degraded`, database/Redis up, and `leadDelivery=disabled`. The diagnostic summary therefore correctly records `productionReadinessParity=false`; this run does not reproduce or clear the production 503.

### P1 — Candidate evidence was destroyed before failure capture

The installed wrapper is the hash-bound `cutover-aa4be70e.sh` (`f05dc2c4cb1c238bd5b7d9d0aa4277fa910c36d1d24ce849da295ed2558a2308`) with `verify-active.py` (`b14df0e52392b0925e44fa1f908cc0b9ca18b842a645c50210e84aa96342420c`). Its failure trap points `current` back and recreates the previous app before any candidate Docker log export. The original candidate container was therefore removed before the 503's server-side request, resolver, pool, and startup records were preserved. Before any future authorized activation, export timestamped logs and `docker inspect` for the exact candidate container immediately after verifier failure and before pointer restoration or `docker compose ... --force-recreate`. This is an instrumentation prerequisite, not permission to retry production now.

### P2 — D does not execute the production readiness or request sequence

The production wrapper accepts readiness only when the JSON body is `status=ready`, database and Redis are `up`, and `leadDelivery=configured`; it then invokes the verifier immediately. The verifier's first requests are home, group, Seoul, departure, campaign, and tour, with no inter-route sleep. D intentionally clears SMTP/lead notification settings, sets `LEAD_DELIVERY_REQUIRED=false`, accepts HTTP 200 with database up while readiness is `degraded`, omits the production lead-delivery dependency, and inserts one-second sleeps after route requests. Thus D's three successful Seoul samples are useful isolated data, but they cannot rule out a startup/order or production-readiness interaction between the two home checks and the first Seoul request.

**Smallest next diagnostic:** keep the restored snapshot, exact pinned app image, isolated network, read-only role, and no production retry. Add a no-side-effect isolated lead-delivery stub/configuration only if it can make the readiness response satisfy the production contract. Then capture logs before the first request and replay the installed verifier's exact no-sleep order, including all six HTML routes and the English checks, while retaining the fixed Host/path allowlist and DML/cleanup guards. If the isolated environment cannot satisfy `leadDelivery=configured` without an external side effect, mark the parity test inconclusive; do not weaken the production gate or infer causality from the current D run.

Current disposition remains **NO-GO for production activation**. The old-clone and D successes do not provide a new production baseline or permit wrapper retry.

## E source review — conditional isolated GO

E is **conditionally safe to execute as one isolated diagnostic**. It retains the pinned image, new restored database and non-superuser read-only role, internal network, media read-only mount, unique Redis prefix, DML/identity/cleanup checks, and no production retry. It now matches the installed verifier's readiness contract (`ready`, database/Redis `up`, `leadDelivery=configured`) and its no-sleep order: six HTML routes, English fallback and English-tour denial, then the Turkey route. The loopback SMTP stub accepts only dummy EHLO/AUTH verification and refuses MAIL/RCPT/DATA; E requires an observed AUTH marker and rejects transport errors or delivery attempts. Protected Docker logs are exported before owned-container cleanup, with export failure recorded without skipping cleanup.

One evidence improvement remains recommended: snapshot and compare the untouched production container's `Id`, `Image`, `StartedAt`, and `RestartCount` before and after E. The current runner compares only the fixed container ID and current pointer, which is adequate for mutation isolation but cannot detect an unrelated restart during the diagnostic. If added without changing the isolation boundary, classify the run as stronger evidence; otherwise retain the limitation in the result.

E still cannot certify production parity: its SMTP endpoint is a local refusing stub, its copied signing secret differs from production, and the app is capped at 1 GiB while production has no such cap. Do not probe the production SMTP service from this audit; even `verify()` performs an external authenticated connection. A successful E run can explain whether the exact startup/request order works when Nodemailer verification completes, but it cannot authorize activation or clear the failed production gate.
