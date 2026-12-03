## NO-GO for `df40ee20` — one P2

**P2 — Normal version pruning permanently blocks publication after a rename.**

The redirect guard requires retained published versions for every incoming historical URL, including during content-only publication. Both collections retain only 50 versions. After an editor renames `/tour/old` to `/tour/new`, enough subsequent saves remove the old-path versions. The next ordinary publication then returns `409 redirect_conflict`, despite unchanged ownership and a valid current Tour/Page pair. The public resolver also depends on that historical provenance.

Relevant source lines are [the published-history requirement](E:/repo/WingsTravel/us110-release-20261127/app/src/tours/wingSideTourRedirect.ts:83), [the unconditional publication call](E:/repo/WingsTravel/us110-release-20261127/app/src/tours/wingSidePublish.ts:98), and [TourProducts’ 50-version limit](E:/repo/WingsTravel/us110-release-20261127/app/src/collections/TourProducts.ts:1237).

**Fix** — Preserve redirect ownership evidence independently of prunable editorial versions, and use it consistently in publication and public resolution. Add a regression covering rename, version pruning, content-only republish, and the old URL.

**Assertion run** — An inline `node` check executed the actual `prepareWingSideTourRedirect` with the repository fixture and mocked database. Content-only publication succeeded before pruning and rejected with `409 redirect_conflict` after removing old-path versions. Assertion passed, exit `0`.

Reviewed the exact diff and connected multisite, revision, locking, redirect, cache, and rollback paths. No other sufficiently established finding is included.

Not checked live — PostgreSQL, browser workflows, or deployment rollback. Harness matrix was unavailable because this checkout lacks its CLI binary. No files changed.