# Disposable acceptance — US087 / US092

Run from `app/`. These suites mutate only a dedicated disposable PostgreSQL database and require an already running local build on port3192. Ordinary `tests/e2e` discovery remains separate.

## Prerequisites

- PostgreSQL16 at `127.0.0.1:5592`, database `wings_us092_us087_test`, user/password `e2e/e2e`.
- Apply the repository PostgreSQL migrations to this empty disposable database. Bootstrap repository seed sites (`wings-group`, `wings-go`), a super-admin, one original WingsGo tour/media record, and the governed WingsGroup `/he-sinh-thai` page. Existing seed may stop on an unrelated redirect validation; inspect its log rather than treating that partial seed as a complete success.
- Never substitute a development/production connection. Setup scripts check the exact connection, schema-push setting and backend overrides before importing Payload config.
- `.env` or process variables point exclusively to that disposable database, with a local test Payload secret and localhost server URL. Setup intentionally refuses schema push or preview-store overrides.

## Preparation

```powershell
$env:DATABASE_URL='postgresql://e2e:e2e@127.0.0.1:5592/wings_us092_us087_test'
$env:PAYLOAD_DB_PUSH='false'
$env:PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR='true'
$env:NODE_OPTIONS='--no-deprecation --import=tsx/esm'
pnpm exec tsx scripts/us092-acceptance-fixtures.ts
pnpm exec tsx scripts/us092-acceptance-editor.ts
```

The catalog preparation creates14 tours/wrappers/departures and a curation; run once against a fresh disposable seed. It writes `artifacts/us092-fixtures.json`. Reusing the same database without resetting can create additional curations/wrappers.

Build and start the local runtime in a separate terminal:

```powershell
pnpm run build --webpack
$env:PORT='3192'
$env:HOSTNAME='0.0.0.0'
node .next/standalone/server.js
```

Carry the disposable environment into that terminal. Webpack supports worktrees whose node_modules junction points outside the worktree; Turbopack rejects this arrangement.

With the runtime ready, provision the US087 page/editor/privileged version restorer:

```powershell
pnpm exec tsx scripts/us087-acceptance-fixtures.ts
Get-Content artifacts/us087-fixture.env | ForEach-Object {
  $pair = $_ -split '=',2
  [Environment]::SetEnvironmentVariable($pair[0],$pair[1],'Process')
}
$env:US092_DISPOSABLE_DATABASE='true'
$env:PLAYWRIGHT_DISABLE_WEB_SERVER='true'
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH='C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:NO_PROXY='localhost,127.0.0.1,::1,wingsgo.local,wingsgroup.local'
$env:HTTP_PROXY=''
$env:HTTPS_PROXY=''
$env:ALL_PROXY=''
pnpm exec playwright test --config playwright.acceptance.config.ts
```

The suites use installed Chrome and map only local tenant hosts to127.0.0.1. The acceptance config starts no web server. US087 editor saves via CMS autosave; restoring protected publication metadata uses its dedicated disposable super-admin. It proves old version sentinels remain unchanged. US092 supplies an explicit repository photograph for missing seed image binaries via a browser route; it does not verify production storage.

Reports: `artifacts/acceptance-report/index.html`; screenshots/results: `artifacts/acceptance-results/`. Do not commit credentials, generated manifests, reports or fixture database contents.

Ordinary discovery on Windows:

```powershell
$env:NODE_OPTIONS='--no-deprecation --import=tsx/esm'
pnpm exec playwright test --list
```
