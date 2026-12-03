# 0011 — Frappe backend integration

Make the custom Frappe application `aqarpro` (Frappe 16 on MariaDB, with Frappe CRM and WhatsApp) the authoritative backend for every workspace journey. Covers GEM-01–21 and GEM-23/24. The frontend keeps the existing screens and gains a server-backed data mode, `NEXT_PUBLIC_MAXPRO_DATA_MODE=frappe`. The browser-local prototype stays the default and is still used for Playwright acceptance.

**Decisions**
- Database: stay on MariaDB.
- Tenant model: extend the existing tenant `CRM Organization` and leads `CRM Lead`; new DocTypes cover membership, audit, publishing, feeds, CRM routing, campaigns and AI logs.
- Plans: QAR 179 / 725 / 1,800, illustrative pending commercial approval.

**In scope**
- Authentication: Frappe session cookie, reached through the same-origin Next rewrite.
- Organization onboarding, invitations and RBAC.
- Canonical property revisions and media upload.
- Per-destination publishing jobs and tokenized pull feeds:
  - Property Finder XML
  - Meta `home_listing` XML
  - universal XML/JSON/CSV
- Signed lead webhooks, dedupe and round-robin routing.
- The CRM commands, viewings and consent-gated replies.
- AI copy and campaign proposals with credit reservation.
- Campaign approvals with ordered, revision-bound receipts.
- Entitlements, plan changes, admin moderation, audit, and public listing pages.

**Out of scope**
- Outbound partner API pushes (no partner contracts exist).
- Payment checkout (the Stripe webhook is verified but no checkout is built).
- S3/CDN storage, PWA, and ad-platform spend.

A job is `accepted` only after partner evidence.
