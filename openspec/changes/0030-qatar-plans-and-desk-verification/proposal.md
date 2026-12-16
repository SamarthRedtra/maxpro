# 0030 — Qatar plans, desk verification, favicon, WhatsApp number (2026-12-16)

**Why:** the user approved replacing the three sample prices (QAR 179 / 725 / 1,800+) with the prices of the Qatar product plan, asked for company verification in the Frappe backend, and supplied the favicon and the WhatsApp number +974 6616 2278.

**Requirements:** GEM-01, GEM-16, REG-07, REG-10, REG-20.

**What changes**
- Agencies: Agency Starter, Professional, Business, Enterprise (from QAR 499 / 999 / 1,999 / 4,000). Owners keep Starter at QAR 179. Freelancer plans exist but stay hidden until brokers can join. The table is in the backend app, `docs/plans.md`.
- The pricing page, the home page, the billing page and the assistant read the prices staff set.
- The desk record *Aqar Verification* gets **Approve**, **Ask for more** and **Reject**. Before, changing its status there did not verify the company.
- A company can no longer change its own verification, status or subscription through the data API. This was possible before.
- The live contact page shows the WhatsApp number instead of a read-only sample form.

**Open:** approval of the limits (properties, team, portals, AI credits). Add-ons from the product plan are not shown.
