# Design

## Plans
The plan codes stay, because subscriptions and tests point at them; the names and prices change (`aqarpro/install.py`, patch `blueprint_plans`).

| Code | Name | Monthly / year (QAR) | Listings | Seats | Portals | AI credits a week | Assistant messages a month | Meta |
|---|---|---|---|---|---|---|---|---|
| freelancer-starter | Freelancer Free | 0 | 3 | 1 | none | none | 100 | no |
| pro | Freelancer Advance | 199 / 1,990 | 25 | 1 | 1 | 10 | 300 | no |
| freelancer-premium | Freelancer Premium | 399 / 3,990 | 50 | 1 | 2 | 30 | 1,000 | yes |
| agency-starter | Agency Advance | 699 / 6,990 | 50 | 5 | 1 | 10 | 1,500 | no |
| agency | Agency Premium | 1,299 / 12,990 | 150 | 15 | 3 | 100 | 5,000 | yes |
| enterprise | Agency Custom | from 2,499 | agreed | agreed | all | agreed | agreed | yes |
| developer | Developer Custom | on request | agreed | agreed | all | agreed | agreed | yes |

- Where the blueprint says *Optional* (portals on the Advance plans, AI on Agency Advance) the plan gets a small allowance: one portal and 10 AI credits a week. Reading it as *none* would leave a new agency on its trial plan unable to publish to any portal. **The owner should confirm these numbers**; staff can change them on the plan in the desk without a release.
- The patch retires `starter` (owners move to Freelancer Free) and `agency-professional` (its companies move to Agency Premium, so nobody loses room), then deletes both plans. A company on a plan of another family starts on its own family's first plan; developers keep theirs.
- "Not included" is shown when a plan allows no portal connector or has no weekly credits. Freelancer Free has no portals and no AI. A standard plan never has unlimited AI (blueprint 9): 0 credits there means none. On Agency Custom and Developer Custom, 0 still means agreed.

## Weekly AI credits and one pool
`Aqar Subscription.credit_week_start` is the Sunday the pool last renewed. The first credit used in a new week, and the daily scheduler, set it to this Sunday and the counter to 0. Assistant messages keep renewing with the monthly period. Each credit is logged with its user in `Aqar AI Request Log`, so the owner's table sums this week's rows per member. At 75, 90 and 100 percent the owners get one email each (`ai_alert_level` remembers the last one this week). Credits used this week never block a plan change.

## Annual billing
`Aqar Subscription Plan.annual_price_qar` (0 = no yearly price) and `Aqar Subscription.billing_cycle`. `apply_plan_change` takes the cycle and refuses *Annual* for a plan without a yearly price. Nothing is charged: there is still no payment provider.

## Published or not
`Aqar Property.status` follows the active jobs but not a suspended or rejected company, and the WhatsApp assistant was given only the draft's lifecycle (for example "reviewed"), which it could read as published. `utils/publication.py` answers with the website's rule: an active job with a snapshot, from a company that is not suspended or rejected. Both assistants and their prompts use it; a portal's status is reported as AqarPro last saw it, never as "showing on the portal".

## Arabic wording
Freelancer is *مستقل* in Arabic (plan names such as *مستقل: المتقدمة*, the sign-up choice, the WhatsApp button). The public pages keep the earlier launch rule that they never say *وسيط مستقل* (independent broker).

## Pricing on the live site
The flag is read at build time. With `NEXT_PUBLIC_PRICING_PAGE=hidden` the pricing page answers 404 and leaves the menus, the footer, the home page, the roadmap page and the sitemap; the assistant's "Plans" link becomes "Talk to us". To also keep the server assistant from quoting prices, staff untick *Show on the pricing page* on the plans.
