## Independent architecture review

**Scope:** The review covers only the supplied plan, contract, `context.ts`, `channel.ts`, and legacy `miniAppCatalog.ts`. The v2 query, endpoint, client, evidence file, and deployment configuration were not supplied, so their behavior cannot be verified.

### P1

- **Price-free evidence can be bypassed by title reuse.** `reviewedTitle` accepts any title in the global `knownTitles` set without matching the tour ID or current field evidence. A CMS title moved to another tour can therefore pass without evidence for that published content, contrary to the contract. Bind approval to `publicId`, field and content hash; review or migrate the legacy title list before relying on it.

- **Preview authorization must remain entirely server-side.** `isInternalPreview` grants price access to any bearer of a shared token. The supplied files do not show how the internal preview obtains or forwards it. Shipping that token in a browser or Mini App bundle would expose price access. Use a server-authenticated entrypoint or server-side proxy, keep the credential out of client code and logs, and test direct Zalo requests for price omission.

### P2

- **Image approval does not establish byte integrity by itself.** The fingerprint covers the source URL and alt text, while the response uses `immutableUrl`. Its immutability, approved bytes and safe URL are not validated in the supplied code. Make the evidence refer to a content hash or storage-enforced immutable asset, validate the returned URL, and test replacement of source and approved assets.

- **Channel review needs a complete projection boundary.** `reviewedText` handles strings, while the contract exposes rich blocks, FAQ, related tours, options and departure labels. The provided code does not establish that every CMS-derived span and label passes review before serialization. Centralize Zalo projection, fail closed for unreviewed content, and test all response fields—including nested blocks and option labels—for changed or withheld text.

- **Pagination and live publication need explicit consistency semantics.** Rechecking publication on every request is appropriate, but changes between pages can cause skips, duplicates or changed totals, especially when sorting by departure or price. Define stable tie-breakers and cursor binding to filters, sort, limit and view; specify how clients restart after catalog changes. Test concurrent unpublishing, departure changes and grouped-tour pagination.

- **Time and availability parity are not yet demonstrated.** The legacy reader filters departures using `departureDate > now`, which can exclude a departure earlier on the current Vietnam business day. The v2 implementation must reuse the website’s actual eligibility and timezone rules, with tests around Vietnam midnight and same-day departures. The legacy reader alone does not prove the website’s intended behavior.

- **`overrideAccess: true` makes every downstream query a security boundary.** `readContext` scopes the site and catalog page, but the supplied v2 readers are absent. Every product, wrapper, departure, relation and media read must independently enforce site and published eligibility; test cross-site references, unpublished relations and a disabled catalog.

### P3

- **Clarify error and response contracts.** Define the HTTP status for invalid preview credentials, how source failures differ from legitimate empty results, and whether `featured` and `upcoming` are omitted or empty on later catalog pages. Verify `Cache-Control: no-store` on success and error responses, including authenticated preview.

- **Make evidence gaps actionable.** Specify a per-tour report identifying withheld field, content version or hash, reason and reviewer status. Acceptance should distinguish intentionally absent CMS content from content withheld for channel review.

No runtime checks were performed; findings about missing v2 components are implementation risks to verify, not confirmed defects.

## Disposition · 23 November 2026

- Bound the 41 previously reviewed tour titles to the published tour ID and exact text. Edited text falls back. Internal pricing uses an authenticated loopback preview and a separate server credential. The public bridge discards incoming authorization. Covered by the channel unit tests and the bridge test.
- Reviewed itinerary, FAQ and service fields by tour. Rich text is bound to the complete field. Where a source paragraph mixes prices and itinerary, the projection verifies both the original paragraph and the exact approved excerpt. An image requires a reviewed immutable asset. The coverage report records pending images.
- Paginate against an ordered-ID digest bound to query and channel. Changing membership invalidates the cursor; the shell restarts from the first page. Departure predicates run on a single row before grouping. Exact IDs stay distinct on the same Vietnam day. Unit tests cover all three cases.
- Published product, wrapper and site are checked for each query. Reuse the web calendar's Vietnam-day rule for a same-day departure that has already left the catalog. Runtime checks before fixture removal covered wrong-site/draft 404s, local dates and distinct price exposure. Post-removal reads cover withdrawal. Source parity and new iPhone proof remain required for cutover.
