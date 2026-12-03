# Design — 0011

## Transport
Browser → `/frappe/*` (Next rewrite) → Frappe. Same-origin `sid` cookie plus `X-Frappe-CSRF-Token`, and an optional `Idempotency-Key`. In frappe mode `proxy.ts` redirects unauthenticated `/workspace` requests to `/sign-in`. That redirect is a UX guard only; Frappe re-authorizes every request.

## Command boundary
`aqarpro/utils/command.py` defines `@org_command(permission, org_from=…)`. It runs, in order:
1. session actor
2. active `Aqar Membership`
3. role matrix (`utils/rbac.py`, ported from `organization-engine.ts`)
4. suspension and maintenance checks
5. idempotency receipt
6. handler
7. append-only `Aqar Audit Event`

Denials are audited durably. Row locks (`SELECT … FOR UPDATE`) serialize:
- property and job revisions;
- quota reservations on the subscription row;
- round-robin cursors;
- the last-owner check.

## Frontend store
`createDemoStore(mode)` keeps the synchronous `DemoContext` API. In frappe mode, `withServer()` (`components/gemini/frappe-store.ts`) handles each command:
1. Run the local engine first. This gives immediate validation and an optimistic update.
2. Call the Frappe command.
3. Re-hydrate from `workspace.bootstrap`.

Server errors trigger a re-hydrate and a visible notice. Some local demo rules conflict with production (fictional aliases, `.example` domains, DEMO intake), so these commands go straight to the server:
- invite
- branding
- org create/select
- CRM intake
- admin

Client ids (`PRP-<uuid>`, `DEMO-CAMPAIGN-<uuid>`) are adopted server-side so optimistic navigation stays valid.

## Publishing and feeds
`approve_and_queue` creates one job per destination:
- `blocked` with the missing list when server preflight fails;
- `queued` with an immutable `payload_snapshot` and locked quota reservations otherwise.

Feeds render snapshots only, so later edits never leak. Partner fetches behave as follows:
- the first fetch moves `queued → in-feed`;
- a job not fetched within 7 days moves to `retry-wait`;
- only `acknowledge` sets `accepted` or `rejected`.

Each (organization, destination) has its own encrypted token with a hashed lookup. Rotation revokes the old URL. Fetches are logged and rate-limited.

## Leads
`intake_lead` deduplicates per (organization, source, event) through a unique receipt key, plus a phone+property 24h rule. Assignment runs under a routing row lock, so a duplicate never advances the cursor. Webhooks use a timestamped HMAC and fail closed. Website enquiries are signed by the Next `/api/enquiry` route, so the browser never holds the secret.

## AI
`ai/gateway.py` handles every AI request:
1. Resolve the provider: an org OpenAI-compatible connector, else the platform default, else a deterministic `template`.
2. Build the prompt from canonical facts only.
3. Reserve credits under lock; refund on failure.
4. Write `Aqar AI Request Log` (no PII).

Output is always a proposal.
