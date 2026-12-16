# 0028 — Showing the plan to customers (2026-12-16)

**Why:** the user supplied a Qatar product plan (six priorities, a suite of AI agents, suggested prices, a GCC order) and asked to show it if the website does not. It did not: the site had features, integrations and three sample prices only.

**Requirements:** GEM-03 (both languages), GEM-21 (AI copy and proposals). Areas 4 to 6 of the plan are not in the Gemini PRD. This change only announces them; building any of them needs its own change.

**Decisions Claude made (reversible)**
- "Them" is taken to mean website visitors and possible customers.
- A page `/roadmap` ("What comes next") with a short version on the home page and links in the menus and footer.
- Each item says whether it works now, needs an outside connection, or is planned. "Works now" is used only for what runs in the real product.
- Not shown, because they are internal: competitor remarks, prices still being tested, month-by-month dates, the GCC order and the legal advice.
- Prices are unchanged. The plan has seven tiers; the product bills three (QAR 179 / 725 / 1,800+).

**Open:** which price list applies.
