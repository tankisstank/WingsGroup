# Independent planning review

**Recommendation: select Option P2—a thin channel adapter around shared Payload queries and operations—as the planning baseline.** Retain one WingsGroup Mini App, with WingsGo as the first transactional journey. This is conditional planning approval, **not approval for schema changes, implementation, account operations, or release**.

Evidence below refers exclusively to the two supplied documents: **Analysis** (`analysis.md`) and **Research** (`zalo-mini-app-wings-research.md`). Severity P1/P2/P3 is separate from the four architecture option labels.

## Architecture comparison

| Option | Assessment |
|---|---|
| **P1: existing website API as-is** | Not a safe integration baseline. Analysis §2 itself identifies website-specific host/site context, Turnstile, trusted-origin governance and unverified price projection. Reuse public endpoints only after contract/security validation; do not weaken their protections for Zalo. |
| **P2: channel adapter + shared Payload operations** | **Smallest safe choice.** Keep content and domain logic shared; isolate Zalo authentication, channel policy, response projection and request validation at the boundary. Shared operations must still enforce customer/site authorization—an adapter is not permission to bypass underlying access controls. |
| **P3: separate booking service** | Defer. Neither document demonstrates a booking capability or scaling requirement that justifies another service and distributed consistency boundary. Reconsider only when discovery establishes an existing external booking authority or requirements that Payload-backed operations cannot safely satisfy. |
| **P4: independent per-brand apps** | Defer. Additional apps do not automatically isolate backend data and multiply operational ownership. Revisit when legal entities, customer-data boundaries or genuinely independent operations require it. |

## Findings

### P1 — Isolation is stated, but not yet an executable authorization contract

**Evidence:** Analysis §4 invariants 2 and 6; Research §§8.1, 8.3.

“One app” must not become “one customer database visible to all brands.” Add acceptance criteria to **US-097/100/101/102/103/104** covering:

- Explicit mapping of Mini App/channel, permitted site, service brand and selling legal entity. Brand navigation is not authorization.
- Server-validated site/customer ownership for reads, writes, staff triage and callbacks, including referenced tour/departure/quote/order records.
- Negative tests for customer A accessing B, staff from another site, substituted record IDs and cross-site references.
- Cache keys partitioned by relevant site/channel/locale; private responses must not enter shared public caches.
- Any shared operation using elevated Payload access must explicitly preserve equivalent authorization checks.

**Gate:** no customer-record or financial workflow until these contracts and negative-test requirements are approved.

### P1 — Staff confirmation is not inventory reservation

**Evidence:** Analysis §4 invariants 3–4 and G2/G3; Research §8.2(B), item 4.

The plan correctly separates lead, order, payment and confirmed service. However, “staff confirmed availability” alone does not prevent another channel selling the same capacity before payment.

**US-103 acceptance gap:** identify the authoritative availability source and define what protects capacity during quote validity. If there is no reliable reservation mechanism, disclose that payment is conditional and define the exception/refund path; do not promise guaranteed booking.

Require tests for two customers competing for remaining capacity, simultaneous website/Mini App activity, quote replacement, expiry, cancellation and late payment. A quote must bind the customer/site, service/departure, party composition, currency, payable amount, conditions and version. Eligibility must be checked atomically when initiating payment; external provider calls need recovery rules, not an assumed cross-system transaction.

### P1 — Payment integrity needs attempt-level and refund-level contracts

**Evidence:** Analysis §4 invariant 5 and G3; Research §8.3.

Signature verification, durable idempotency and atomic updates are sound starting requirements, but insufficiently specific for **US-104**.

Add acceptance criteria for:

- Provider-prescribed signature verification; validate merchant/environment, order reference, amount and currency against server-held expectations.
- Client success screens never establishing payment truth.
- Durable, appropriately scoped uniqueness for provider transactions/events and idempotent payment initiation. Same idempotency key with a different payload must fail.
- Multiple payment attempts against one order, duplicate/out-of-order callbacks, provider timeout after successful creation, and crash/retry recovery.
- Distinct order, payment, fulfilment and refund states. A second successful payment must become a reconciliation exception—not a second booking.
- Authorized full/partial refunds, bounded by eligible captured funds, with independent idempotency, provider confirmation and reconciliation. “Refund requested” must not mean “refunded.”

Persist financial state independently of Redis and OA delivery. Name an accountable exception/refund owner before opening deposits.

### P2 — Cookie-free authentication still needs a complete lifecycle

**Evidence:** Analysis §§3–4; Research §§5.1–5.3.

The documents require server verification and header-based sessions, but do not define identity binding, session renewal/revocation or recovery after app restart.

For **US-101**, require verified app-scoped identity, provider-approved token validation/exchange, short-lived session behavior, expired/replayed exchange rejection, logout/revocation and failed-exchange tests. Do not merge customers solely because phone numbers match. Phone consent is not authorization to access an existing customer's records.

Define supported token storage and renewal without assuming browser cookies or browser storage. Keep anonymous browsing independent of phone permission. CORS must allow required methods/headers without becoming an authentication mechanism. Preserve website anti-abuse controls; specify equivalent channel-appropriate abuse protection for Zalo writes.

### P2 — Privacy and cross-brand referral require operational acceptance criteria

**Evidence:** Analysis §4 invariants 6–7; Research §§8.1, 9.

For **US-098/101/102/105/106**, specify purpose, recipient legal entity, fields, access roles, retention and deletion handling. Separate necessary service processing from optional cross-brand marketing consent; record applicable notice/consent versions and withdrawal behavior.

A referral must not silently expose the customer's complete history to another brand. Include logs, analytics, exports, backups and processors in the data inventory. Define lawful financial-record retention exceptions rather than promising unconditional immediate deletion. Keep passport/eKYC collection outside MVP.

The documents' legal and platform assertions remain source claims, not legal conclusions independently verified in this review.

### P2 — Gates need evidence owners and explicit authority boundaries

**Evidence:** Analysis §§5–6; Research §§10–13.

Add a gate checklist recording **requirement → evidence → environment/date → accountable owner → approver → unresolved blocker**.

Minimum evidence includes current provider contracts/policies, actual legal-entity and permission approvals, API authorization tests, sandbox financial recovery tests, website regression, real-device Zalo results, reconciliation procedures and incident ownership.

Keep account creation, credential configuration, submission for review, deployment, publishing and enabling payment as separately authorized actions. Rollback must stop new payment initiation without abandoning callbacks, reconciliation or refunds for existing attempts.

### P3 — Tracking and brand mapping need reconciliation checks

**Evidence:** Analysis §§1, 5–7; Research §§1, 8.1.

The Analysis explicitly corrects Research's WingSide classification. Treat the exact `wing-side` mapping and service description as an item requiring source-owner confirmation—not something inferred from the research taxonomy.

Retain **E11 → US-097–106** under the core WingsGroup project as proposed. Require stable identifiers and an explicit mapping among source documents, story files and Plane items; prevent duplicate imports and accidental dependency assignments. Preserve “planned,” zero implementation proof and the explanation that **November 14, 2026** dates are planning checkpoints, not delivery commitments. Actual mappings were not inspected.

## Smallest safe next plan

1. Complete **US-097 discovery contracts** and **US-098 ownership/compliance evidence**, using P2 as the hypothesis—not a commitment to new collections.
2. Keep existing Payload content and operations authoritative; introduce only the channel boundary needed by validated contracts.
3. Add the acceptance gaps above before implementation stories become ready.
4. Keep the selected booking/deposit scope. If prerequisites fail, block selling; do not silently substitute a consultation-only launch.
5. Require fresh independent review before core schema decisions and before release, with findings resolved or explicitly returned as blockers.

**Checked:** two read-only PowerShell reads, both exit 0; the second recovered the initially truncated research section. No files/accounts changed, no children spawned, and no Harness/Plane writes performed.

**Not checked:** repository implementation, story acceptance criteria, live Zalo/provider behavior, legal validity or tracking state. These are planning gaps and unverified assumptions—not demonstrated production defects.