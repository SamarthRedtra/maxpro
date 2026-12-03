# Tasks — 0011

- [x] DocTypes: Membership, Audit Event, Idempotency Receipt, Platform Settings, Verification, Property Revision, Publishing Job/Attempt, Feed Access, Feed Fetch Log, Lead Routing, Lead Event Receipt, Lead Assignment, Lead Message, Viewing, Channel Cost, Campaign, AI Request Log
- [x] Extend Aqar Property, Property Media, Subscription Plan (plan_code), Connector Config; CRM Organization and CRM Lead custom fields
- [x] Command boundary, RBAC, tenant scoping, desk permission hooks, transactional quotas
- [x] APIs: session, organizations, property, publishing, feeds, connectors, crm, webhooks, ai, campaigns, billing, admin, public, workspace
- [x] Backend tests (31): cross-tenant denial, stale revision, approval reset, quotas (portal/listing/seat/downgrade), idempotency replay/conflict, last owner, feed snapshot isolation/rotation/CSV guard, webhook fail-closed/signature/replay, dedupe without cursor advance, round-robin, consent, Stripe signature, campaign approval invalidation, AI credits
- [x] Frontend: data mode, same-origin rewrite, Frappe client, repository, server-backed store, session bar, sign-in/register/invite, media upload, AI draft, live feeds, server job statuses, public listings + signed enquiry
- [x] E2E `tests/e2e/frappe-integration.spec.ts` (signup → publish → feed → enquiry → CRM)
- [ ] Partner onboarding: confirm Property Finder / Meta feed schema versions with each partner account
- [ ] Payment gateway selection and checkout; tax/invoice policy
- [ ] Production deployment: HTTPS, secrets (`aqarpro_webhook_secret`, `stripe_webhook_secret`, AI keys), backups, monitoring
- [ ] Native-speaker Arabic review of new strings; independent security review
