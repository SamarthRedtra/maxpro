# 0034 — Meeting of 17 December and the blueprint plans (2026-12-22)

**Why:** the meeting "AqarPro discussion – User journey – 17.12.26" closed with 25 action points, and the client sent the *AqarPro Product and Commercial Blueprint v1* with the new price list. The website, the workspace, WhatsApp and the server all follow the blueprint after this change.

**Owner decisions (22 December):** AI credits are a weekly allowance that renews on Sunday; all members share one company pool, everyone sees used and left, the owner also sees who used them, and warnings come at 75, 90 and 100 percent; owners use the freelancer plans (the QAR 179 Starter plan goes).

**Requirements:** GEM-01 (sign-up, roles, invitations), GEM-02 (listing photos), GEM-16 (WhatsApp), GEM-17 (public homes), GEM-18 (quotas), GEM-19 (plans and prices), GEM-21 (AI). Blueprint v1 sections 5–9 and Appendix A.

| # | Point | State |
|---|---|---|
| 1 | Recently added homes and newest filter on the home page | This change. The API now gives each home its first-listed date |
| 2 | Images missing in the database | Checked locally: every listing with photos has its files; three drafts have none. The live server needs the same check (tasks) |
| 3 | Terms acceptance mandatory | Website already. WhatsApp now asks for a tap on *I accept* before an account is made |
| 4 | Freelancer option at sign-up | This change (account type `broker`, shown as Freelancer) |
| 5 | No developer option at sign-up | Reversed on 27 December (0035). At first: Existing developer accounts keep working; AqarPro sets developers up on Developer Custom |
| 6 | Authorised signatory QID | This change: name and QID number required for companies, QID copy optional |
| 7–8 | Cover photo | This change: the first uploaded photo is the cover, in any room, never a floor plan. Existing covers are corrected by a patch |
| 9 | Assistant said a listing was published when it was not | This change: both assistants use the public website's rule |
| 10, 12 | WhatsApp scenarios and login | This change: *login* from a number that is not linked signs the person in with their email and a code |
| 11 | Assistant on the account page | This change |
| 13 | Marketing WhatsApp number in Meta | Owner task in Meta Business Manager |
| 14 | NDA | Owner task |
| 15 | OpenRouter credits | Owner task |
| 16 | Pricing on a development site only | This change: `NEXT_PUBLIC_PRICING_PAGE=hidden` hides prices on the site that sets it |
| 17 | Current plan and upgrade in the navigation | This change |
| 18 | Weekly credits | This change |
| 19 | Invitations through WhatsApp | This change: after the email goes out, the owner can send the same link on WhatsApp |
| 20 | Monthly / annual switch | This change. A year costs ten months (blueprint 6) |
| 21 | Invoices and receipts from the dashboard | Link added. The list stays empty until a payment provider is chosen |
| 22 | AI usage and shared pool | This change |
| 23 | Google login | Built in 0010-era work; waits for the Google console keys |
| 24–25 | Freelancer plans, plans from the segments document | This change (blueprint plans) |

**Plans:** Freelancer Free 0, Freelancer Advance 199 / 1,990 a year, Freelancer Premium 399 / 3,990, Agency Advance 699 / 6,990, Agency Premium 1,299 / 12,990, Agency Custom from 2,499 (agreed), Developer Custom (price on request). Seekers stay free. The blueprint gives the limits only as words (low, higher, negotiated), so **every number of listings, seats, portals and credits is a proposal for the owner to approve** (design.md).

**Out of scope:** the browser demo keeps its plans and wording. No payment provider, add-ons or deploy.
