# Independent Critical-CH patch review

**Date:** 2026-11-13 (ICT)  
**Scope:** `us-closure-20261112/pool-deployment/performance-remediation-20261113/source-fix/app/next.config.ts` and its focused unit test. Review only; no source or test edits.

## Assessment

The post-processing approach is sound for the current routes and installed versions (`@payloadcms/next` 3.84.1, Next.js 16.2.6). I found no P1 implementation defect. This review does not approve deployment or establish an R4 performance pass.

Payload's installed `withPayload` adds `Accept-CH`, `Vary`, and `Critical-CH` for `/:path*` after the app's configured headers (`app/node_modules/@payloadcms/next/dist/withPayload/withPayload.js:91-106`). The candidate wraps that returned config, removes only `Critical-CH` case-insensitively, then appends it on `/admin/:path*` (`app/next.config.ts:136-153`). Next's installed route matcher compiles the rules, and its resolver applies each matching header rule in sequence (`app/node_modules/next/dist/server/lib/router-utils/filesystem.js:94-105,293`; `app/node_modules/next/dist/server/lib/router-utils/resolve-routes.js:540-562,621-632`). This ordering leaves the admin no-store, API/preview no-store, security, transport-security, `Accept-CH`, and `Vary` rules intact while restricting `Critical-CH` to admin paths.

The route matches the actual Payload admin page at `app/src/app/(payload)/admin/[[...segments]]/page.tsx`; `payload.config.ts` has no custom admin route. The installed Payload theme helper reads the hint for server-side admin theme selection (`app/node_modules/@payloadcms/next/dist/utilities/getRequestTheme.js:3-21`). Public pages share `app/src/app/(frontend)/layout.tsx`, which renders per-site tokens from settings and site code. The public app source has no `Sec-CH-Prefers-Color-Scheme` read; its `InitTheme` returns `null`, and its client theme provider uses DOM/local storage (with WingsGroup and WingsGo forced light). Therefore the proposed public-header removal does not remove a hint used by public SSR.

## Findings

- **P1: None found.** The candidate is narrowly scoped and preserves the existing security/cache rules.
- **P2: Release evidence is still insufficient.** The 10-row diagnostic is explicitly `CAPTURED_NOT_A_GATE`, uses the same immutable candidate with alternating local-proxy treatment, unthrottled Chrome, and runs after AGY exits. All five controls show `criticalCHRestart` of about 1.98–2.16 seconds and `redirectCount=1`; all five public-only proxy treatments show zero restart and zero redirects. The proxy log also shows the treatment removes outgoing `Critical-CH`. This supports a shared browser restart cost in the tested public navigation; it does not establish an R4 candidate regression, quiet-client performance, or a release gate result. No performance PASS is recorded, seven old flags remain, and the 20:29 ICT November 13, 2026 activation cutoff has passed. No scope or expiry extension is assumed.
- **P3: Global cache variance remains by design.** The patch preserves Payload's global `Accept-CH` and `Vary: Sec-CH-Prefers-Color-Scheme`. Public SSR does not read that hint, so any shared cache that stores these responses may retain unnecessary theme variants. This is inherited behavior and outside the authorized patch; cache behavior was not measured here.
- **P3: The unit test uses a Next internal API.** `criticalClientHints.unit.spec.ts:1,18-22` imports `buildCustomRoute` from `next/dist/server/...`. This exercises the installed matcher and passed, but the deep import may need adjustment when Next changes internals.

The focused test asserts the hint on `/admin` and a nested admin path, its absence on representative public/API/`/next`/prefix-neighbor paths, and preservation of `Accept-CH`, `Vary`, security, HSTS, and private no-store behavior (`app/tests/unit/criticalClientHints.unit.spec.ts:12-67`). It verifies config-level matching, not emitted HTTP headers, browser restart behavior after this source patch, or the admin theme in a browser. A first admin navigation may still incur the intended critical-hint restart when the browser has not supplied its preference.

## Checks performed

- `git diff -- app/next.config.ts` — reviewed; the diff is limited to post-processing `withPayload`'s returned headers.
- `pnpm run test:unit -- tests/unit/criticalClientHints.unit.spec.ts` (from `app/`) — exit 0; 1 test file and 1 test passed.
- `scripts/harness.ps1 query matrix` — exit 0.
- No build, browser run, deployment, or Plane action was performed.

Skipped: full performance gate and browser verification. Risk: public `Vary` remains global, and the R4 release status remains unapproved.
