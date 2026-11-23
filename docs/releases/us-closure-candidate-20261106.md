# Local release candidate — November 6, 2026

Status: prepared and tested locally; **not deployed, not production approved**.

Base production revision: `8054e258fb9dd622d262c342253457770ee5a864`. This checkout directly inherits that revision and its US094 calendar/departure policy. It integrates the authorized US075/077/086 routing, authoring and media fixes, together with previously requested US087/092 acceptance/simulator changes. US056/086 bounded content repairs remain separate operational work; no content SQL is run by this application package.

## Verified

- Independent physical dependencies: `pnpm install --offline --frozen-lockfile --ignore-scripts`, exit0. Node/pnpm and package lock unchanged.
- `pnpm run build -- --webpack`, TypeScript and postbuild, exit0. Build ID `uOY74qOiFxu5S89ZkyrDB`.
- `pnpm run test:unit`:189 files,1786/1786, exit0. Initial three failures were obsolete EN fixture/expectation assumptions; corrected fixtures retain cursor-reset assertions and strict EN publication checks.
- `pnpm run test:component -- --maxWorkers=2`:72 files,541/541, exit0. Existing jsdom media/navigation warnings remain, no failing test.
- Scoped ESLint for changed source/tests exit0: 0 errors, 148 warnings (including explicit-any and unused-variable warnings). This is not a warning-free lint result.
- Actual standalone native HTTP16/16, raw unknown/noncanonical tour GET/HEAD12/12, all26 EN307-to-VI200/lang/hreflang/sitemap cases pass.
- Actual assigned-site CMS login, real preview mint, cross-domain handoff, scoped EN preview and invalid-grant cases10/10 pass. Authorized published preview now has `X-Robots-Tag:noindex, nofollow` and `Cache-Control:private, no-store`; anonymous VI lacks that preview header.
- Local package script exit0; archive3652 entries,40,737,897B, SHA256 `397f735098a72158ebf9046d988aed9b44a44896fdd44180881c5422ec6495d2`. Integrity test and independent extraction pass; no .env/database/private key/public media or nested zip. ARM64 native execution has not run.

Evidence logs are retained in the parent task folder `E:/repo/WingsTravel/us-closure-20261106/`: build-release-webpack.log, release-full-unit-final.log, release-full-component.log, release-scoped-eslint.log, us086-preview-release-final.log, http-boundary-release-final.log, raw-tour-http-release-final.log, us086-locale-release-final.log, package-integrity.json and package-extraction.json.

## Limits and release gates

Keep11 WingSide tours draft, with55 published localized routes as the agreed public target. Do not run the historical whole-catalog importer: it assumes22 published and disables versions. The new local-only bounded content executor proves66 leaves/23 version appends, zero-write reapply and append-only inverse, but unconditionally refuses production before connection. Its independent review identifies external maintenance exclusion, backup/actual restore, deployed immutable app/operations identity and supported cache/public readback as required before production enablement.

Local responsive media reduces transferred bytes65.64%; median simulated mobile LCP remains7,781.64ms, above budget. Neither these Windows diagnostics nor separate public baseline are the paired exact-image ARM64 gate. Do not infer full performance acceptance, field CWV/GSC, production mail delivery, or stakeholder acceptance from these checks.

No push, deploy, publish, production cache purge or production data mutation is included. Production release remains NO-GO until the existing Oracle ARM64 and performance runbooks are satisfied and deployment is authorized.
