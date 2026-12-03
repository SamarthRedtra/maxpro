# Frappe backend integration

## Authentication and tenancy — GEM-01/17
**Given** a signed-out visitor, **when** they open `/workspace`, **then** they are redirected to sign-in.

**Signup**
- Signup creates the user, organization, owner membership and Starter trial in one transaction.
- Signup then starts a session.

**Every request**
- Each mutation, list, document, file and feed request is scoped to the caller's active memberships.
- A member of organization A cannot read, list or write organization B's records. Such attempts are audited as denied.

**Invitations**
- An invitation reserves a seat.
- An invitation never sets a password on an existing account.

**Ownership**
- The last active owner cannot be demoted or removed.

## Canonical property — GEM-02/03/04
**Revisions**
- Each revision is stored as an immutable snapshot.
- A stale `expected_revision` returns 409.

**Review**
- A change to facts clears the review.
- Approval requires a human action.

**Invalidation:** a new revision invalidates moderation and campaign approvals bound to older revisions.

**Media**
- Uploaded images are stripped of EXIF/GPS metadata.
- Only uploaded, processed media satisfies publishing checks.

## Publishing and feeds — GEM-05…09/18/20
**Queuing**
- Approve-and-queue needs explicit approval and the current revision.
- It creates one job per destination: `blocked` with reasons, or `queued` with a quota reservation and an immutable payload snapshot.

**Feeds**
- Feeds expose only snapshots of active jobs.
- Rotating a token revokes the old URL immediately.

**Status evidence**
- A partner fetch moves a job to in-feed.
- Only partner acknowledgement moves it to accepted or rejected.

## Leads — GEM-13…16/24
**Webhooks**
- Webhooks without a configured secret are rejected.
- Webhooks need a valid timestamped signature inside 5 minutes.

**Duplicates:** a duplicate source event never creates a second lead and never advances round-robin.

**Replies:** a reply requires recorded consent.

**Viewings:** two viewings cannot be booked for the same agent at the same time.

## AI and campaigns — GEM-10/11/21
**AI requests**
- An AI request reserves plan credits, and a failure refunds them.
- Output uses only canonical facts and stays a proposal.

**Approval order:** campaign approvals follow policy, then advertiser (business owner), then MaxPro admin (platform).

**Invalidation:** any material edit or property revision clears all receipts.

**Caps**
- Budget caps are 500 / 5,000 / 25,000 QAR.
- Starter has no Meta.

## Billing — GEM-18/19
**Plan changes:** a downgrade is blocked while usage exceeds the target plan.

**Payment webhooks**
- Stripe webhooks require a valid `Stripe-Signature`.
- Other gateways are disabled.
