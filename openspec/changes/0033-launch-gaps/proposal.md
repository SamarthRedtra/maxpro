# 0033 — Launch gaps (2026-12-17)

**Why:** a review of the live site on 17 December listed 14 gaps that must close before launch.

**What the review saw:** the build from before pull request #9. Its exact texts ("MaxPro / AqarPro", "Sample property detail", "Fictional demonstration record") exist in commit `7e6b43c8` and are gone from `main`. The five public listings are the ones `aqarpro/demo.py` creates.

**Requirements:** GEM-01, GEM-02, GEM-03, GEM-08, GEM-16, GEM-17, GEM-18. The review also cites FR-WEB-03, FR-LST-02, AIS-06 and REG-04/11/19; those documents are not in this repository.

| # | Gap | State |
|---|---|---|
| 1 | Search and filters | Already on `main`. The roadmap page still called them planned; fixed here. Map search and comparison stay planned |
| 2 | Photos do not load | Not reproduced here. Needs a check on the server (design.md) |
| 3 | Search engine settings | This change, plus `NEXT_PUBLIC_SITE_URL` when the live site is built |
| 4 | Names in browser tabs | This change. Eleven public pages and the workspace on `main` still had demo titles or descriptions. Pages that show only invented agencies and homes now send the visitor to the real ones |
| 5 | Payment | Waits for a provider. The Invoices error is fixed here |
| 6 | Listing page | This change |
| 7 | Brokers | This change |
| 8 | Roles | Landlord and broker leave the list here. Read-only role and "own work only" wait for a rule |
| 9 | Country | This change |
| 10 | Terms consent | This change. **The terms text itself is still marked as a draft** and needs the approved version before launch |
| 11 | Google and Apple | Built. Waits for keys |
| 12 | Projects and units | Own change, waits for approval |
| 13 | Test portal | Own change, waits for approval. Bayut/Dubizzle and Google Ads leave the live lists here |
| 14 | "Furnished" | Not invented: the record says Furnished and the page did not show it. Page and listing number fixed here |

**Out of scope:** the browser demo keeps its wording and behaviour. No migrate or deploy is part of this change.
