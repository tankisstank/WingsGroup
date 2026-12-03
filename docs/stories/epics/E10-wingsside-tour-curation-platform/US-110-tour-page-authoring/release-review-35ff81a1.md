**GO** — no blocking finding in the five-file delta.

- Durable `payload-kv` ownership removes dependence on pruned versions for content-only publication and 301 resolution. Unproven legacy redirects still fail closed.
- No schema or migration changes.
- Redirect and ownership writes share the caller’s active PostgreSQL transaction; errors propagate without an independent commit, preserving atomic rollback.
- Ownership validates source path, site, page and tour. Existing cross-tenant collision checks remain enforced; conflicting retained history still blocks resolution.

Checked: `git diff df40ee20 35ff81a1`, including expanded production-code context; both commands exited 0. Added tests cover pruning, ownership conflicts and legacy fallback.

Not rerun: PostgreSQL/public-resolver, publication 24/24 and unit 94/94 results are user-supplied. No edits or deployment.
Risk: reverting to the old code restores the pruning failure; this patch does not backfill legacy ownership.